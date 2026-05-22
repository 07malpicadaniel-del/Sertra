"use client";
import React, { useState, useEffect } from 'react';
import { Package, Plus, Save, X, Edit2, Loader2 } from 'lucide-react';

interface Item {
  id: string;
  name: string;
  sku: string;
  price: string | number;
  stock: number;
}

export const InventoryWidget = () => {
  const [items, setItems] = useState<Item[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Item>>({});

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    try {
      const res = await fetch('http://localhost:4000/api/items');
      const data = await res.json();
      if (data.success) setItems(data.items);
    } catch (error) {
      console.error("Error fetching items:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddNew = async () => {
    try {
      const res = await fetch('http://localhost:4000/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Nuevo Producto', sku: `SKU-${Math.floor(Math.random() * 10000)}`, price: 0, stock: 0 }),
      });
      const data = await res.json();
      if (data.success) {
        setItems([data.item, ...items]);
        startEditing(data.item);
      }
    } catch (error) {
      console.error("Error creating item:", error);
    }
  };

  const startEditing = (item: Item) => {
    setEditingId(item.id);
    setEditForm(item);
  };

  const handleSave = async (id: string) => {
    try {
      const res = await fetch(`http://localhost:4000/api/items/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      const data = await res.json();
      if (data.success) {
        setItems(items.map(i => i.id === id ? data.item : i));
        setEditingId(null);
      }
    } catch (error) {
      console.error("Error updating item:", error);
    }
  };

  return (
    <div className="w-full h-full flex flex-col p-6 pt-4 bg-transparent text-slate-800 dark:text-zinc-100">
      
      <div className="shrink-0 flex items-center justify-between mb-6 border-b border-slate-200 dark:border-zinc-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-500/10 rounded-lg">
            <Package className="text-indigo-500" size={24} />
          </div>
          <h2 className="text-lg font-bold tracking-wide uppercase text-slate-800 dark:text-zinc-100">Catálogo / Inventario</h2>
        </div>
        <button 
          onClick={handleAddNew} 
          className="flex items-center gap-2 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 px-4 py-2 rounded-xl text-sm font-bold transition-all border border-indigo-200 dark:border-indigo-500/20 shadow-sm"
        >
          <Plus size={16} /><span>Añadir Fila</span>
        </button>
      </div>

      <div className="flex-1 w-full overflow-y-auto custom-scrollbar pb-6 relative">
        {isLoading ? (
          <div className="flex justify-center items-center h-full">
            <Loader2 className="animate-spin text-indigo-500" size={32} />
          </div>
        ) : (
          /* Envolvemos la tabla en un div con bordes estrictos y fondo sólido para que se vea como un componente delimitado */
          <div className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-[#121214] shadow-sm">
            <table className="w-full text-left border-collapse">
              
              <thead className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800">
                <tr className="text-slate-500 dark:text-zinc-400 text-[10px] uppercase tracking-widest">
                  <th className="py-4 pl-6 font-bold w-2/5">Producto</th>
                  <th className="py-4 font-bold">SKU</th>
                  <th className="py-4 font-bold">Precio</th>
                  <th className="py-4 font-bold text-center">Stock</th>
                  <th className="py-4 pr-6 font-bold text-right">Acciones</th>
                </tr>
              </thead>
              
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60">
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-12 text-sm text-slate-400 dark:text-zinc-600 font-mono">
                      [ INVENTARIO VACÍO ]
                    </td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-zinc-800/30 transition-colors group text-sm">
                      
                      <td className="py-3 pl-6 pr-4">
                        {editingId === item.id ? (
                          <input type="text" className="w-full border border-slate-300 dark:border-zinc-700 rounded px-2 py-1 outline-none focus:border-indigo-500 bg-white dark:bg-zinc-950 text-slate-800 dark:text-zinc-100" value={editForm.name || ''} onChange={(e) => setEditForm({...editForm, name: e.target.value})} autoFocus />
                        ) : ( <span className="font-semibold text-slate-700 dark:text-zinc-200">{item.name}</span> )}
                      </td>

                      <td className="py-3 pr-4">
                        {editingId === item.id ? (
                          <input type="text" className="w-full border border-slate-300 dark:border-zinc-700 rounded px-2 py-1 outline-none bg-white dark:bg-zinc-950 text-slate-600 dark:text-zinc-300 font-mono text-xs" value={editForm.sku || ''} onChange={(e) => setEditForm({...editForm, sku: e.target.value})} />
                        ) : ( <span className="text-slate-500 dark:text-zinc-500 font-mono text-xs tracking-wider">{item.sku}</span> )}
                      </td>

                      <td className="py-3 pr-4">
                        {editingId === item.id ? (
                          <div className="flex items-center"><span className="text-slate-400 mr-1">$</span><input type="number" className="w-20 border border-slate-300 dark:border-zinc-700 rounded px-2 py-1 outline-none bg-white dark:bg-zinc-950 text-slate-700 dark:text-zinc-200 font-mono text-xs" value={editForm.price || ''} onChange={(e) => setEditForm({...editForm, price: e.target.value})} /></div>
                        ) : ( <span className="text-slate-700 dark:text-zinc-300 font-mono font-semibold">${Number(item.price).toFixed(2)}</span> )}
                      </td>

                      <td className="py-3 pr-4 text-center">
                        {editingId === item.id ? (
                          <input type="number" className="w-16 mx-auto text-center border border-slate-300 dark:border-zinc-700 rounded px-2 py-1 outline-none bg-white dark:bg-zinc-950 text-slate-700 dark:text-zinc-200 font-mono text-xs" value={editForm.stock || 0} onChange={(e) => setEditForm({...editForm, stock: parseInt(e.target.value) || 0})} />
                        ) : ( 
                          <div className={`inline-flex items-center justify-center min-w-[32px] px-2 py-0.5 rounded-full font-mono text-xs font-bold ${item.stock > 10 ? 'bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : item.stock > 0 ? 'bg-amber-100 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400' : 'bg-red-100 dark:bg-red-500/10 text-red-700 dark:text-red-400'}`}>
                            {item.stock}
                          </div> 
                        )}
                      </td>

                      <td className="py-3 pr-6 text-right">
                        {editingId === item.id ? (
                          <div className="flex justify-end gap-2">
                            <button onClick={() => setEditingId(null)} className="p-1 text-slate-400 hover:text-red-500"><X size={16} /></button>
                            <button onClick={() => handleSave(item.id)} className="p-1 text-indigo-500 hover:text-indigo-400"><Save size={16} /></button>
                          </div>
                        ) : ( 
                          <button onClick={() => startEditing(item)} className="p-1 text-slate-400 dark:text-zinc-600 hover:text-indigo-500 dark:hover:text-indigo-400 opacity-0 group-hover:opacity-100 transition-all">
                            <Edit2 size={16} />
                          </button> 
                        )}
                      </td>

                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};