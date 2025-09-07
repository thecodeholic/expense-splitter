import React, { useState, useEffect } from 'react';
import { validateExpenseTitle, validateExpenseAmount, getValidationClass, isFormValid } from '../lib/validation';

interface ExpenseFormProps {
    onSubmit: (data: { title: string; amount: number }) => Promise<void>;
    isSubmitting?: boolean;
}

export default function ExpenseForm({ onSubmit, isSubmitting = false }: ExpenseFormProps) {
    const [title, setTitle] = useState('');
    const [amount, setAmount] = useState('');
    const [errors, setErrors] = useState<{ title?: string; amount?: string }>({});
    const [focusedField, setFocusedField] = useState<string | null>(null);

    // Real-time validation
    useEffect(() => {
        const newErrors: { title?: string; amount?: string } = {};

        if (title) {
            const titleValidation = validateExpenseTitle(title);
            if (!titleValidation.isValid) {
                newErrors.title = titleValidation.message;
            }
        }

        if (amount) {
            const amountValidation = validateExpenseAmount(amount);
            if (!amountValidation.isValid) {
                newErrors.amount = amountValidation.message;
            }
        }

        setErrors(newErrors);
    }, [title, amount]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Final validation
        const titleValidation = validateExpenseTitle(title);
        const amountValidation = validateExpenseAmount(amount);

        const newErrors: { title?: string; amount?: string } = {};
        if (!titleValidation.isValid) {
            newErrors.title = titleValidation.message;
        }
        if (!amountValidation.isValid) {
            newErrors.amount = amountValidation.message;
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        try {
            await onSubmit({
                title: title.trim(),
                amount: parseFloat(amount),
            });
            setTitle('');
            setAmount('');
            setErrors({});
        } catch (error) {
            console.error('Error submitting expense:', error);
        }
    };

    return (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center">
                <svg className="w-5 h-5 mr-2 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Add New Expense
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label htmlFor="expense-title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Title <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                        <input
                            type="text"
                            id="expense-title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            onFocus={() => setFocusedField('title')}
                            onBlur={() => setFocusedField(null)}
                            className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-2 dark:bg-gray-700 dark:text-white transition-all duration-200 mobile-text-size mobile-tap-target ${getValidationClass(!!errors.title, focusedField === 'title')}`}
                            placeholder="e.g., Dinner at restaurant"
                            disabled={isSubmitting}
                            maxLength={120}
                            autoComplete="off"
                        />
                        {title && (
                            <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                                <div className={`w-2 h-2 rounded-full ${
                                    errors.title ? 'bg-red-500' : 'bg-green-500'
                                }`} />
                            </div>
                        )}
                    </div>
                    {errors.title && (
                        <p className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-center">
                            <svg className="w-4 h-4 mr-1 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            {errors.title}
                        </p>
                    )}
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        {title.length}/120 characters
                    </p>
                </div>

                <div>
                    <label htmlFor="expense-amount" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Amount <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <span className="text-gray-500 dark:text-gray-400 text-sm font-medium">$</span>
                        </div>
                        <input
                            type="number"
                            id="expense-amount"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            onFocus={() => setFocusedField('amount')}
                            onBlur={() => setFocusedField(null)}
                            step="0.01"
                            min="0.01"
                            max="999999.99"
                            className={`w-full pl-8 pr-4 py-3 border-2 rounded-xl focus:ring-2 dark:bg-gray-700 dark:text-white transition-all duration-200 mobile-text-size mobile-tap-target ${getValidationClass(!!errors.amount, focusedField === 'amount')}`}
                            placeholder="0.00"
                            disabled={isSubmitting}
                            autoComplete="off"
                        />
                        {amount && (
                            <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                                <div className={`w-2 h-2 rounded-full ${
                                    errors.amount ? 'bg-red-500' : 'bg-green-500'
                                }`} />
                            </div>
                        )}
                    </div>
                    {errors.amount && (
                        <p className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-center">
                            <svg className="w-4 h-4 mr-1 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            {errors.amount}
                        </p>
                    )}
                </div>

                <button
                    type="submit"
                    disabled={isSubmitting || !isFormValid(errors) || !title.trim() || !amount}
                    className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white px-6 py-3 rounded-xl font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2 mobile-tap-target"
                >
                    {isSubmitting ? (
                        <>
                            <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            <span>Adding...</span>
                        </>
                    ) : (
                        <>
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                            </svg>
                            <span>Add Expense</span>
                        </>
                    )}
                </button>
            </form>
        </div>
    );
}
