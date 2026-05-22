"use client";
import React, { useState, useEffect } from 'react';
// ... el resto de tu código
import { BarChart3, TrendingUp, Package, Loader2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

interface TopProduct {
  name: string;
  sold: string;
  revenue: string;
}

interface StatsData {
  totalRevenue: string;
  topProducts: TopProduct[];
}

export const StatsWidget = () => {
  const [data, setData] = useState<StatsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await fetch('http://localhost:4000/api/stats');
      const json = await res.json();
      if (json.success) {
        setData({
          totalRevenue: json.totalRevenue,
          topProducts: json.topProducts,
        });
      }
    } catch (error) {
      console.error('Error cargando estadísticas:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="w-full bg-white p-6 rounded-2xl shadow-xl border border-gray-200 mt-4 h-64 flex items-center justify-center">
        <Loader2 className="animate-spin text-purple-500" size={40} />
      </div>
    );
  }

  // Preparamos los datos para Recharts
  const chartData = data?.topProducts.map(p => ({
    name: p.name,
    Ingresos: Number(p.revenue),
    Vendidos: Number(p.sold)
  })) || [];

  return (
    <div className="w-full bg-white p-6 rounded-2xl shadow-xl border border-gray-200 mt-4">
      
      {/* Header y Resumen Rápido */}
      <div className="flex items-center justify-between mb-8 border-b border-gray-100 pb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-purple-100 rounded-xl">
            <BarChart3 className="text-purple-600" size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Estadísticas</h2>
            <p className="text-sm text-gray-500">Rendimiento histórico de tu negocio</p>
          </div>
        </div>

        <div className="text-right">
          <p className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-1">Ingresos Totales</p>
          <div className="flex items-center gap-2 text-3xl font-black text-emerald-600">
            <TrendingUp size={24} />
            <span>${Number(data?.totalRevenue || 0).toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Gráfico de los Top Productos */}
      <div>
        <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-6 flex items-center gap-2">
          <Package size={16} /> Productos Más Rentables
        </h3>
        
        {chartData.length === 0 ? (
          <div className="h-48 flex items-center justify-center bg-gray-50 rounded-xl border border-dashed border-gray-200 text-gray-400">
            Aún no hay ventas registradas para generar gráficos.
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#9ca3af', fontSize: 12 }} 
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#9ca3af', fontSize: 12 }} 
                  tickFormatter={(value) => `$${value}`}
                />
                <Tooltip 
                  cursor={{ fill: '#f9fafb' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="Ingresos" fill="#8b5cf6" radius={[4, 4, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

    </div>
  );
};