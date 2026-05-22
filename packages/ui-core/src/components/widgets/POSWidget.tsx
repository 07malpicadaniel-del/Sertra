"use client";
import React, { useState, useEffect } from 'react';
// ... el resto de tu código
import { ShoppingCart, Plus, Minus, Trash2, CreditCard, Loader2, PackageOpen } from 'lucide-react';

interface Item {
  id: string;
  name: string;
  price: string | number;
  stock: number;
}

interface CartItem extends Item {
  quantity: number;
}

export const POSWidget = () => {
  const [availableItems, setAvailableItems] = useState<Item[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Cargar productos para que el usuario pueda agregarlos a la venta
  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    try {
      const res = await fetch('http://localhost:4000/api/items');
      const data = await res.json();
      if (data.success) {
        setAvailableItems(data.items);
      }
    } catch (error) {
      console.error('Error cargando productos para POS:', error);
    }
  };

  const addToCart = (item: Item) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (existing) {
        // Evitar vender más del stock disponible
        if (existing.quantity >= item.stock) return prev;
        return prev.map((i) => (i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      if (item.stock > 0) {
        return [...prev, { ...item, quantity: 1 }];
      }
      return prev;
    });
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const newQty = item.quantity + delta;
          if (newQty > 0 && newQty <= item.stock) {
            return { ...item, quantity: newQty };
          }
        }
        return item;
      })
    );
  };

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((i) => i.id !== id));
  };

  // Totalizador dinámico
  const total = cart.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setIsProcessing(true);
    setStatusMsg(null);

    try {
      const res = await fetch('http://localhost:4000/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cart }),
      });
      const data = await res.json();

      if (data.success) {
        setStatusMsg({ text: '¡Venta completada con éxito!', type: 'success' });
        setCart([]); // Vaciamos el carrito
        fetchItems(); // Refrescamos para ver el stock actualizado
      } else {
        setStatusMsg({ text: data.error || 'Error procesando la venta.', type: 'error' });
      }
    } catch (error) {
      console.error('Error en checkout:', error);
      setStatusMsg({ text: 'Error de conexión con el servidor.', type: 'error' });
    } finally {
      setIsProcessing(false);
      // Ocultar mensaje después de 3 segundos
      setTimeout(() => setStatusMsg(null), 3000);
    }
  };

  return (
    <div className="w-full bg-white p-6 rounded-2xl shadow-xl border border-gray-200 mt-4 flex flex-col h-[550px]">
      
      {/* Header */}
      <div className="flex items-center justify-between mb-6 border-b border-gray-100 pb-4">
        <div className="flex items-center gap-3">
          <ShoppingCart className="text-emerald-500" size={28} />
          <h2 className="text-2xl font-bold text-gray-800">Caja de Cobro</h2>
        </div>
        {statusMsg && (
          <div className={`px-4 py-2 rounded-lg text-sm font-semibold animate-pulse ${
            statusMsg.type === 'success' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
          }`}>
            {statusMsg.text}
          </div>
        )}
      </div>

      <div className="flex gap-6 h-full overflow-hidden">
        
        {/* Columna Izquierda: Catálogo Rápido */}
        <div className="w-1/2 flex flex-col border-r border-gray-100 pr-6">
          <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Productos Disponibles</h3>
          <div className="overflow-y-auto pr-2 space-y-3 flex-1">
            {availableItems.filter(item => item.stock > 0).length === 0 ? (
              <div className="flex flex-col items-center justify-center h-32 text-gray-400 text-sm">
                <PackageOpen size={32} className="mb-2 opacity-50" />
                No hay productos con stock.
              </div>
            ) : (
              availableItems.filter(item => item.stock > 0).map(item => (
                <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 border border-gray-100 rounded-xl hover:border-emerald-200 transition-colors">
                  <div>
                    <p className="font-semibold text-gray-700">{item.name}</p>
                    <p className="text-xs text-gray-500">Stock: {item.stock} | ${Number(item.price).toFixed(2)}</p>
                  </div>
                  <button 
                    onClick={() => addToCart(item)}
                    className="p-2 bg-white border border-gray-200 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors"
                  >
                    <Plus size={18} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Columna Derecha: Ticket / Carrito */}
        <div className="w-1/2 flex flex-col">
          <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Ticket de Venta</h3>
          
          <div className="flex-1 overflow-y-auto pr-2 space-y-3">
            {cart.length === 0 ? (
              <div className="flex items-center justify-center h-32 text-gray-400 text-sm border-2 border-dashed border-gray-100 rounded-xl">
                El carrito está vacío
              </div>
            ) : (
              cart.map(item => (
                <div key={item.id} className="flex flex-col p-3 bg-white border border-gray-200 rounded-xl shadow-sm">
                  <div className="flex justify-between items-start mb-2">
                    <span className="font-semibold text-gray-800">{item.name}</span>
                    <span className="font-bold text-gray-600">${(Number(item.price) * item.quantity).toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <div className="flex items-center gap-3 bg-gray-50 p-1 rounded-lg border border-gray-200">
                      <button onClick={() => updateQuantity(item.id, -1)} className="p-1 text-gray-500 hover:text-red-500 transition-colors">
                        <Minus size={14} />
                      </button>
                      <span className="font-medium text-sm w-4 text-center">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.id, 1)} className="p-1 text-gray-500 hover:text-emerald-500 transition-colors">
                        <Plus size={14} />
                      </button>
                    </div>
                    <button onClick={() => removeFromCart(item.id)} className="p-1 text-gray-400 hover:text-red-500 transition-colors">
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Resumen y Botón de Cobro */}
          <div className="mt-4 pt-4 border-t border-gray-200 flex flex-col gap-4">
            <div className="flex justify-between items-center px-2">
              <span className="text-gray-500 font-medium">Total</span>
              <span className="text-3xl font-black text-gray-800">${total.toFixed(2)}</span>
            </div>
            
            <button 
              onClick={handleCheckout}
              disabled={cart.length === 0 || isProcessing}
              className={`w-full flex items-center justify-center gap-2 py-4 rounded-xl text-lg font-bold transition-all shadow-lg ${
                cart.length === 0 || isProcessing 
                  ? 'bg-gray-200 text-gray-400 shadow-none cursor-not-allowed' 
                  : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/30'
              }`}
            >
              {isProcessing ? (
                <Loader2 size={24} className="animate-spin" />
              ) : (
                <>
                  <CreditCard size={24} />
                  <span>Completar Venta</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};