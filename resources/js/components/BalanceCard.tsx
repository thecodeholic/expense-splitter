import React from 'react';
import { Balance } from '../types';

interface BalanceCardProps {
    balance: Balance;
    isCurrentUser?: boolean;
}

export default function BalanceCard({ balance, isCurrentUser = false }: BalanceCardProps) {
    const netAmount = parseFloat(balance.net.toString());
    const isPositive = netAmount > 0;
    const isNegative = netAmount < 0;
    const isZero = netAmount === 0;

    const getNetColor = () => {
        if (isPositive) return 'text-green-600 dark:text-green-400';
        if (isNegative) return 'text-red-600 dark:text-red-400';
        return 'text-gray-600 dark:text-gray-400';
    };

    const getNetBgColor = () => {
        if (isPositive) return 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-700';
        if (isNegative) return 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-700';
        return 'bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600';
    };

    const getNetIcon = () => {
        if (isPositive) {
            return (
                <svg className="w-5 h-5 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                </svg>
            );
        }
        if (isNegative) {
            return (
                <svg className="w-5 h-5 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                </svg>
            );
        }
        return (
            <svg className="w-5 h-5 text-gray-600 dark:text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
        );
    };

    const getNetLabel = () => {
        if (isPositive) return 'Gets back';
        if (isNegative) return 'Owes';
        return 'Settled';
    };

    return (
        <div className={`p-6 rounded-2xl border-2 transition-all duration-200 ${
            isCurrentUser
                ? 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-700'
                : getNetBgColor()
        }`}>
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg ${
                        isCurrentUser
                            ? 'bg-indigo-500 text-white'
                            : isPositive
                            ? 'bg-green-500 text-white'
                            : isNegative
                            ? 'bg-red-500 text-white'
                            : 'bg-gray-400 text-white'
                    }`}>
                        {balance.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <h3 className={`font-bold text-lg ${
                            isCurrentUser
                                ? 'text-indigo-900 dark:text-indigo-100'
                                : 'text-gray-900 dark:text-white'
                        }`}>
                            {balance.name}
                            {isCurrentUser && (
                                <span className="ml-2 text-xs bg-indigo-100 dark:bg-indigo-800 text-indigo-800 dark:text-indigo-200 px-2 py-1 rounded-full">
                                    You
                                </span>
                            )}
                        </h3>
                    </div>
                </div>
                <div className="text-right">
                    <div className={`text-2xl font-bold ${getNetColor()}`}>
                        {isPositive ? '+' : ''}{balance.net}
                    </div>
                    <div className={`text-sm font-medium ${getNetColor()} flex items-center space-x-1`}>
                        {getNetIcon()}
                        <span>{getNetLabel()}</span>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-200 dark:border-gray-600">
                <div className="text-center">
                    <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Paid</div>
                    <div className="text-lg font-semibold text-gray-900 dark:text-white">
                        {balance.paid_total}
                    </div>
                </div>
                <div className="text-center">
                    <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Owed</div>
                    <div className="text-lg font-semibold text-gray-900 dark:text-white">
                        {balance.owed_total}
                    </div>
                </div>
            </div>
        </div>
    );
}
