import fs from 'fs';
import path from 'path';
import { pool } from './index';

const initDB = async () => {
  try {
    // Leemos el archivo schema.sql
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    console.log('Construyendo tablas en PostgreSQL...');
    
    // Ejecutamos todo el SQL de golpe
    await pool.query(schema);
    
    console.log('✅ Base de datos inicializada correctamente. Las tablas están listas.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error inicializando la base de datos:', error);
    process.exit(1);
  }
};

initDB();