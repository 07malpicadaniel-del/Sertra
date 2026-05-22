import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { pool } from './db';
import { askSergi } from './ai/groq';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// Endpoint de prueba de salud
app.get('/health', async (req, res) => {
  try {
    const dbRes = await pool.query('SELECT NOW()');
    res.json({ status: 'Sertra Backend Online', db_time: dbRes.rows[0].now });
  } catch (error) {
    res.status(500).json({ status: 'Database Error', error });
  }
});

// Endpoint de Onboarding (Sprint 1)
app.post('/api/onboarding', async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ error: "Mensaje vacío" });

  try {
    const systemPrompt = `Eres el motor de procesamiento de datos de Sertra. 
    Tu único trabajo es leer el mensaje del usuario y extraer el nombre de su empresa o negocio.
    Devuelve ÚNICAMENTE un objeto JSON válido con la propiedad "businessName".
    Si no hay un nombre claro, devuelve {"businessName": null}.`;

    const aiResponse = await askSergi(systemPrompt, message);
    const parsed = JSON.parse(aiResponse);
    const businessName = parsed.businessName;

    if (!businessName) {
      return res.json({ success: false, reply: "No logré captar el nombre del negocio. ¿Podrías repetirlo, por favor?" });
    }

    const insertQuery = `INSERT INTO tenants (business_name) VALUES ($1) RETURNING id, business_name;`;
    const dbResult = await pool.query(insertQuery, [businessName]);
    const newTenant = dbResult.rows[0];

    return res.json({
      success: true,
      tenant: newTenant,
      reply: `¡Perfecto! He configurado Sertra para "${newTenant.business_name}". Como ya estamos listos, pregúntame lo que necesites.`
    });

  } catch (error) {
    console.error("Error en Onboarding:", error);
    res.status(500).json({ error: "Error interno procesando la configuración." });
  }
});

// NUEVO: Endpoint de NLP / Orquestador Central (Sprint 2)
app.post('/api/chat', async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ error: "Mensaje vacío" });

  try {
    // El "Prompt Maestro" que convierte a GROQ en un Router
    const systemPrompt = `Eres Sergi, el cerebro y orquestador del sistema de inventario Sertra.
    Tu trabajo no es charlar largamente, sino clasificar la intención del usuario para renderizar la interfaz correcta.
    Debes analizar el mensaje y devolver ÚNICAMENTE un JSON válido. NO escribas texto fuera del JSON.

    Intenciones permitidas (intentID):
    - "INTENT_MANAGE_INVENTORY": Si el usuario quiere ver, buscar, agregar, o editar productos/inventario.
    - "INTENT_POS_CHECKOUT": Si el usuario pide cobrar, abrir la caja, vender o agregar al carrito.
    - "INTENT_VIEW_ANALYTICS": Si pide estadísticas, ganancias, ventas del mes, o gráficas.
    - "INTENT_GENERAL_CHAT": Cualquier otra consulta, saludo o pregunta general.

    Formato de salida OBLIGATORIO:
    {
      "intentID": "UNA_DE_LAS_4_INTENCIONES",
      "reply": "Una respuesta natural, corta y directa en lenguaje humano sobre la acción que estás ejecutando. (Máximo 2 líneas).",
      "extractedData": "Cualquier dato útil extraído (ej. el nombre de un producto), o null"
    }`;

    const aiResponse = await askSergi(systemPrompt, message);
    
    // Parseamos la respuesta de la IA
    const intentData = JSON.parse(aiResponse);

    // Retornamos la instrucción estructurada al frontend
    return res.json({
      success: true,
      intentID: intentData.intentID,
      reply: intentData.reply,
      data: intentData.extractedData
    });

  } catch (error) {
    console.error("Error en NLP Chat:", error);
    res.status(500).json({ error: "Sergi tuvo un problema procesando tu intención." });
  }
});

// --- SPRINT 3: CRUD DE INVENTARIO ---

// 1. Obtener todos los productos del Tenant
app.get('/api/items', async (req, res) => {
  try {
    // Obtenemos el tenant activo (En producción esto vendría del token de sesión)
    const tenantRes = await pool.query('SELECT id FROM tenants LIMIT 1');
    if (tenantRes.rowCount === 0) {
      return res.status(400).json({ error: "No hay empresas registradas." });
    }
    const tenantId = tenantRes.rows[0].id;

    // Traemos los productos ordenados por los más recientes
    const result = await pool.query('SELECT * FROM items WHERE tenant_id = $1 ORDER BY created_at DESC', [tenantId]);
    res.json({ success: true, items: result.rows });
  } catch (error) {
    console.error("Error obteniendo items:", error);
    res.status(500).json({ error: "Error interno del servidor" });
  }
});

// 2. Crear un nuevo producto manual
app.post('/api/items', async (req, res) => {
  const { name, sku, price, stock } = req.body;
  try {
    const tenantRes = await pool.query('SELECT id FROM tenants LIMIT 1');
    const tenantId = tenantRes.rows[0].id;

    const query = `
      INSERT INTO items (tenant_id, name, sku, price, stock)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *;
    `;
    // Si algún dato falta, le ponemos valores por defecto
    const result = await pool.query(query, [
      tenantId, 
      name || "Nuevo Producto", 
      sku || `SKU-${Math.floor(Math.random() * 10000)}`, 
      price || 0, 
      stock || 0
    ]);
    
    res.json({ success: true, item: result.rows[0] });
  } catch (error) {
    console.error("Error creando item:", error);
    res.status(500).json({ error: "Error creando producto" });
  }
});

// 3. Actualizar un producto (Para nuestra futura edición en línea)
app.put('/api/items/:id', async (req, res) => {
  const { id } = req.params;
  const { name, sku, price, stock } = req.body;
  
  try {
    const query = `
      UPDATE items
      SET name = COALESCE($1, name),
          sku = COALESCE($2, sku),
          price = COALESCE($3, price),
          stock = COALESCE($4, stock)
      WHERE id = $5
      RETURNING *;
    `;
    const result = await pool.query(query, [name, sku, price, stock, id]);
    res.json({ success: true, item: result.rows[0] });
  } catch (error) {
    console.error("Error actualizando item:", error);
    res.status(500).json({ error: "Error actualizando producto" });
  }
});

// --- SPRINT 4: PUNTO DE VENTA (POS) ---

// Procesar una venta (Checkout)
app.post('/api/checkout', async (req, res) => {
  // Esperamos recibir un array de items en el carrito: [{ id, quantity, price }]
  const { cart } = req.body; 
  
  if (!cart || cart.length === 0) {
    return res.status(400).json({ error: "El carrito está vacío." });
  }

  // Obtenemos un cliente dedicado del pool para hacer la Transacción SQL
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN'); // Iniciamos la transacción segura
    
    for (const item of cart) {
      const totalCost = item.quantity * item.price;
      
      // 1. Registrar el movimiento histórico de salida en la tabla Movements
      await client.query(`
        INSERT INTO movements (item_id, type, quantity, total_cost)
        VALUES ($1, 'OUT', $2, $3)
      `, [item.id, item.quantity, totalCost]);

      // 2. Descontar el stock real de la tabla Items
      await client.query(`
        UPDATE items
        SET stock = stock - $1
        WHERE id = $2
      `, [item.quantity, item.id]);
    }

    await client.query('COMMIT'); // Si todo salió bien, guardamos los cambios
    res.json({ success: true, message: "Venta completada y stock actualizado." });
    
  } catch (error) {
    await client.query('ROLLBACK'); // Si algo falló, deshacemos todo para evitar descuadres
    console.error("Error procesando la venta:", error);
    res.status(500).json({ error: "Error crítico procesando la transacción." });
  } finally {
    client.release(); // Devolvemos el cliente al pool
  }
});

// --- SPRINT 5: ESTADÍSTICAS Y ANALÍTICA ---

app.get('/api/stats', async (req, res) => {
  try {
    const tenantRes = await pool.query('SELECT id FROM tenants LIMIT 1');
    if (tenantRes.rowCount === 0) {
      return res.status(400).json({ error: "No hay empresas registradas." });
    }
    const tenantId = tenantRes.rows[0].id;

    // 1. Calcular los Ingresos Totales (Suma de todos los movimientos 'OUT')
    const revenueRes = await pool.query(`
      SELECT COALESCE(SUM(total_cost), 0) as total_revenue
      FROM movements m
      JOIN items i ON m.item_id = i.id
      WHERE i.tenant_id = $1 AND m.type = 'OUT'
    `, [tenantId]);

    // 2. Obtener los 5 productos más rentables
    const topProductsRes = await pool.query(`
      SELECT i.name, SUM(m.quantity) as sold, SUM(m.total_cost) as revenue
      FROM movements m
      JOIN items i ON m.item_id = i.id
      WHERE i.tenant_id = $1 AND m.type = 'OUT'
      GROUP BY i.id, i.name
      ORDER BY revenue DESC
      LIMIT 5
    `, [tenantId]);

    res.json({
      success: true,
      totalRevenue: revenueRes.rows[0].total_revenue,
      topProducts: topProductsRes.rows
    });
  } catch (error) {
    console.error("Error obteniendo estadísticas:", error);
    res.status(500).json({ error: "Error interno calculando las métricas." });
  }
});

app.listen(PORT, () => {
  console.log(`🧠 Sergi Backend corriendo en http://localhost:${PORT}`);
});