import React from 'react';
import { Settlement, Member } from '../types';

interface SettlementsListProps {
    settlements: Settlement[];
    members: Member[];
}

export default function SettlementsList({ settlements, members }: SettlementsListProps) {
    if (settlements.length === 0) {
        return (
            <div className="text-center py-8">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 dark:bg-green-900/20 rounded-full mb-4">
                    <svg className="w-8 h-8 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                    All Settled Up!
                </h3>
                <p className="text-gray-500 dark:text-gray-400">
                    No money needs to be transferred between members.
                </p>
            </div>
        );
    }

    const getMemberName = (memberId: number) => {
        const member = members.find(m => m.id === memberId);
        return member ? member.display_name : `Member ${memberId}`;
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center space-x-2 mb-4">
                <svg className="w-6 h-6 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                </svg>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Who owes whom
                </h3>
            </div>

            <div className="space-y-3">
                {settlements.map((settlement, index) => (
                    <div
                        key={index}
                        className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-600 rounded-xl hover:border-indigo-300 dark:hover:border-indigo-500 transition-all duration-200"
                    >
                        <div className="flex items-center space-x-4">
                            <div className="flex items-center space-x-2">
                                <div className="w-8 h-8 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center">
                                    <span className="text-sm font-semibold text-red-600 dark:text-red-400">
                                        {getMemberName(settlement.from_member_id).charAt(0).toUpperCase()}
                                    </span>
                                </div>
                                <span className="font-medium text-gray-900 dark:text-white">
                                    {getMemberName(settlement.from_member_id)}
                                </span>
                            </div>

                            <div className="flex items-center space-x-2 text-gray-400">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                                </svg>
                                <span className="text-sm">pays</span>
                            </div>

                            <div className="flex items-center space-x-2">
                                <div className="w-8 h-8 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center">
                                    <span className="text-sm font-semibold text-green-600 dark:text-green-400">
                                        {getMemberName(settlement.to_member_id).charAt(0).toUpperCase()}
                                    </span>
                                </div>
                                <span className="font-medium text-gray-900 dark:text-white">
                                    {getMemberName(settlement.to_member_id)}
                                </span>
                            </div>
                        </div>

                        <div className="text-right">
                            <div className="text-xl font-bold text-gray-900 dark:text-white">
                                {settlement.amount}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-xl">
                <div className="flex items-start space-x-3">
                    <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div>
                        <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-200 mb-1">
                            Settlement Summary
                        </h4>
                        <p className="text-sm text-blue-700 dark:text-blue-300">
                            These are the minimal transfers needed to settle all debts.
                            Each person should pay the amount shown to settle up completely.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
