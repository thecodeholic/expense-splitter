import React, { useState } from 'react';
import { Expense } from '../types';

interface ExpenseListProps {
    expenses: Expense[];
    currentSessionId: string;
    onEdit: (expense: Expense) => void;
    onDelete: (expenseId: number) => void;
    isDeleting?: number | null;
}

export default function ExpenseList({ expenses, currentSessionId, onEdit, onDelete, isDeleting }: ExpenseListProps) {
    const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
    const [editTitle, setEditTitle] = useState('');
    const [editAmount, setEditAmount] = useState('');
    const [editErrors, setEditErrors] = useState<{ title?: string; amount?: string }>({});

    const handleEditStart = (expense: Expense) => {
        setEditingExpense(expense);
        setEditTitle(expense.title);
        setEditAmount(Number(expense.amount).toString());
        setEditErrors({});
    };

    const handleEditCancel = () => {
        setEditingExpense(null);
        setEditTitle('');
        setEditAmount('');
        setEditErrors({});
    };

    const handleEditSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingExpense) return;

        setEditErrors({});

        // Basic validation
        const newErrors: { title?: string; amount?: string } = {};
        if (!editTitle.trim()) {
            newErrors.title = 'Title is required';
        }
        if (!editAmount || parseFloat(editAmount) <= 0) {
            newErrors.amount = 'Amount must be greater than 0';
        }

        if (Object.keys(newErrors).length > 0) {
            setEditErrors(newErrors);
            return;
        }

        try {
            await onEdit({
                ...editingExpense,
                title: editTitle.trim(),
                amount: parseFloat(editAmount),
            });
            handleEditCancel();
        } catch (error) {
            console.error('Error updating expense:', error);
        }
    };

    const canEditOrDelete = (expense: Expense) => {
        return expense.created_by_session === currentSessionId;
    };

    if (expenses.length === 0) {
        return (
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700 p-8">
                <div className="text-center">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full mb-4">
                        <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                        No expenses yet
                    </h3>
                    <p className="text-gray-500 dark:text-gray-400">
                        Start by adding your first expense to track shared costs.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center">
                <svg className="w-5 h-5 mr-2 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Expenses ({expenses.length})
            </h3>

            <div className="space-y-3">
                {expenses.map((expense) => (
                    <div
                        key={expense.id}
                        className="p-4 border-2 border-gray-200 dark:border-gray-600 rounded-xl hover:border-gray-300 dark:hover:border-gray-500 transition-colors"
                    >
                        {editingExpense?.id === expense.id ? (
                            <form onSubmit={handleEditSubmit} className="space-y-3">
                                <div>
                                    <input
                                        type="text"
                                        value={editTitle}
                                        onChange={(e) => setEditTitle(e.target.value)}
                                        className={`w-full px-3 py-2 border-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white ${
                                            editErrors.title ? 'border-red-300 dark:border-red-600' : 'border-gray-200 dark:border-gray-600'
                                        }`}
                                        placeholder="Expense title"
                                    />
                                    {editErrors.title && (
                                        <p className="mt-1 text-sm text-red-600 dark:text-red-400">{editErrors.title}</p>
                                    )}
                                </div>
                                <div>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <span className="text-gray-500 dark:text-gray-400 text-sm">$</span>
                                        </div>
                                        <input
                                            type="number"
                                            value={editAmount}
                                            onChange={(e) => setEditAmount(e.target.value)}
                                            step="0.01"
                                            min="0.01"
                                            className={`w-full pl-8 pr-3 py-2 border-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white ${
                                                editErrors.amount ? 'border-red-300 dark:border-red-600' : 'border-gray-200 dark:border-gray-600'
                                            }`}
                                            placeholder="0.00"
                                        />
                                    </div>
                                    {editErrors.amount && (
                                        <p className="mt-1 text-sm text-red-600 dark:text-red-400">{editErrors.amount}</p>
                                    )}
                                </div>
                                <div className="flex space-x-2">
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors"
                                    >
                                        Save
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleEditCancel}
                                        className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg font-medium hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        ) : (
                            <div className="flex items-center justify-between">
                                <div className="flex-1">
                                    <h4 className="font-semibold text-gray-900 dark:text-white">
                                        {expense.title}
                                    </h4>
                                    <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
                                        <span>Paid by {expense.payer?.display_name}</span>
                                        <span>•</span>
                                        <span>{new Date(expense.created_at).toLocaleDateString('en-US', {
                                            month: 'short',
                                            day: 'numeric',
                                            hour: '2-digit',
                                            minute: '2-digit'
                                        })}</span>
                                    </div>
                                </div>
                                <div className="flex items-center space-x-3">
                                    <span className="text-lg font-bold text-gray-900 dark:text-white">
                                        ${Number(expense.amount).toFixed(2)}
                                    </span>
                                    {canEditOrDelete(expense) && (
                                        <div className="flex space-x-1">
                                            <button
                                                onClick={() => handleEditStart(expense)}
                                                className="p-2 text-gray-400 hover:text-blue-500 transition-colors"
                                                title="Edit expense"
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                </svg>
                                            </button>
                                            <button
                                                onClick={() => onDelete(expense.id)}
                                                disabled={isDeleting === expense.id}
                                                className="p-2 text-gray-400 hover:text-red-500 transition-colors disabled:opacity-50"
                                                title="Delete expense"
                                            >
                                                {isDeleting === expense.id ? (
                                                    <svg className="animate-spin w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                    </svg>
                                                ) : (
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                    </svg>
                                                )}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}
