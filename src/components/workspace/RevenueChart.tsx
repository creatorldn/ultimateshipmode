import React from 'react';
import { AreaChart, Area, ResponsiveContainer, YAxis } from 'recharts';

interface RevenueChartProps {
    data: Array<{ date: string; value: number }>;
}

export default function RevenueChart({ data }: RevenueChartProps) {
    if (!data || data.length < 2) {
        return null;
    }

    // Calculate if trend is positive
    const isPositive = data[data.length - 1].value >= data[0].value;
    const strokeColor = isPositive ? '#22c55e' : '#ef4444';
    const fillColor = isPositive ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)';

    return (
        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
            <AreaChart data={data} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                <defs>
                    <linearGradient id={`gradient-${isPositive ? 'positive' : 'negative'}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={strokeColor} stopOpacity={0.3} />
                        <stop offset="100%" stopColor={strokeColor} stopOpacity={0} />
                    </linearGradient>
                </defs>
                <YAxis domain={['dataMin', 'dataMax']} hide />
                <Area
                    type="monotone"
                    dataKey="value"
                    stroke={strokeColor}
                    strokeWidth={2}
                    fill={`url(#gradient-${isPositive ? 'positive' : 'negative'})`}
                    dot={false}
                    activeDot={false}
                />
            </AreaChart>
        </ResponsiveContainer>
    );
}
