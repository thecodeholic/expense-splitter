import { Head, useForm } from '@inertiajs/react';
import React, { useState, useEffect } from 'react';
import { Member, Expense } from '../types';
import ExpenseForm from '../components/ExpenseForm';
import ExpenseList from '../components/ExpenseList';
import BalancesSection from '../components/BalancesSection';

interface Group {
    id: number;
    name: string;
    share_token: string;
    owner_session_id: string;
    created_at: string;
}

interface GroupPageProps {
    group: Group;
    isOwner: boolean;
    currentMember: Member | null;
    members: Member[];
}

export default function Group({ group, isOwner, currentMember, members }: GroupPageProps) {
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [copied, setCopied] = useState(false);
    const [showJoinModal, setShowJoinModal] = useState(false);
    const [displayName, setDisplayName] = useState('');
    const [joinError, setJoinError] = useState('');
    const [isJoining, setIsJoining] = useState(false);
    const [membersList, setMembersList] = useState(members);
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [isSubmittingExpense, setIsSubmittingExpense] = useState(false);
    const [isDeletingExpense, setIsDeletingExpense] = useState<number | null>(null);
    const [balancesRefreshTrigger, setBalancesRefreshTrigger] = useState(0);
    const { delete: destroy, processing } = useForm();

    // Check if user needs to join on component mount
    useEffect(() => {
        if (!currentMember) {
            setShowJoinModal(true);
        }
    }, [currentMember]);

    // Load expenses when component mounts or when currentMember changes
    useEffect(() => {
        if (currentMember) {
            loadExpenses();
        }
    }, [currentMember]);

    const loadExpenses = async () => {
        try {
            const response = await fetch(`/groups/${group.share_token}/expenses`);
            const data = await response.json();
            if (response.ok) {
                setExpenses(data.expenses);
            }
        } catch (error) {
            console.error('Error loading expenses:', error);
        }
    };

    const refreshBalances = () => {
        setBalancesRefreshTrigger(prev => prev + 1);
    };

    const handleJoin = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!displayName.trim()) return;

        setIsJoining(true);
        setJoinError('');

        try {
            const response = await fetch(`/groups/${group.share_token}/join`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                },
                body: JSON.stringify({ display_name: displayName }),
            });

            const data = await response.json();

            if (response.ok) {
                setShowJoinModal(false);
                // Refresh the page to get updated member data
                window.location.reload();
            } else {
                setJoinError(data.errors?.display_name?.[0] || 'Failed to join group');
            }
        } catch (error) {
            setJoinError('Failed to join group. Please try again.');
        } finally {
            setIsJoining(false);
        }
    };

    const handleExpenseSubmit = async (data: { title: string; amount: number }) => {
        setIsSubmittingExpense(true);
        try {
            const response = await fetch(`/groups/${group.share_token}/expenses`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                },
                body: JSON.stringify(data),
            });

            const result = await response.json();
            if (response.ok) {
                setExpenses(prev => [result.expense, ...prev]);
                refreshBalances(); // Refresh balances when expense is added
            } else {
                console.error('Error creating expense:', result);
            }
        } catch (error) {
            console.error('Error creating expense:', error);
        } finally {
            setIsSubmittingExpense(false);
        }
    };

    const handleExpenseEdit = async (expense: Expense) => {
        try {
            const response = await fetch(`/groups/${group.share_token}/expenses/${expense.id}`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                },
                body: JSON.stringify({
                    title: expense.title,
                    amount: expense.amount,
                }),
            });

            const result = await response.json();
            if (response.ok) {
                setExpenses(prev => prev.map(e => e.id === expense.id ? result.expense : e));
                refreshBalances(); // Refresh balances when expense is edited
            } else {
                console.error('Error updating expense:', result);
            }
        } catch (error) {
            console.error('Error updating expense:', error);
        }
    };

    const handleExpenseDelete = async (expenseId: number) => {
        setIsDeletingExpense(expenseId);
        try {
            const response = await fetch(`/groups/${group.share_token}/expenses/${expenseId}`, {
                method: 'DELETE',
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                },
            });

            if (response.ok) {
                setExpenses(prev => prev.filter(e => e.id !== expenseId));
                refreshBalances(); // Refresh balances when expense is deleted
            } else {
                const result = await response.json();
                console.error('Error deleting expense:', result);
            }
        } catch (error) {
            console.error('Error deleting expense:', error);
        } finally {
            setIsDeletingExpense(null);
        }
    };

    const handleDelete = () => {
        destroy(`/groups/${group.share_token}`, {
            onSuccess: () => {
                // Redirect will be handled by the controller
            },
        });
    };

    const copyShareLink = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error('Failed to copy: ', err);
        }
    };

    return (
        <>
            <Head title={`${group.name} - SplitWise`}>
                <link rel="preconnect" href="https://fonts.bunny.net" />
                <link href="https://fonts.bunny.net/css?family=inter:400,500,600,700" rel="stylesheet" />
            </Head>

            {/* Join Group Modal */}
            {showJoinModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-8">
                        <div className="text-center mb-6">
                            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl mb-4 shadow-lg">
                                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                </svg>
                            </div>
                            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                                Join {group.name}
                            </h2>
                            <p className="text-gray-600 dark:text-gray-400">
                                Choose a display name to join this group
                            </p>
                        </div>

                        <form onSubmit={handleJoin} className="space-y-4">
                            <div>
                                <label htmlFor="displayName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Display Name
                                </label>
                                <input
                                    type="text"
                                    id="displayName"
                                    value={displayName}
                                    onChange={(e) => setDisplayName(e.target.value)}
                                    className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
                                    placeholder="Enter your display name"
                                    required
                                    disabled={isJoining}
                                />
                                {joinError && (
                                    <p className="mt-2 text-sm text-red-600 dark:text-red-400">{joinError}</p>
                                )}
                            </div>

                            <div className="flex space-x-3">
                                <button
                                    type="submit"
                                    disabled={isJoining || !displayName.trim()}
                                    className="flex-1 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white px-6 py-3 rounded-xl font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                                >
                                    {isJoining ? (
                                        <>
                                            <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                            <span>Joining...</span>
                                        </>
                                    ) : (
                                        <>
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                            </svg>
                                            <span>Join Group</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Background with gradient and animated elements */}
            <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-cyan-50 dark:from-gray-900 dark:via-gray-800 dark:to-indigo-900 relative overflow-hidden">
                {/* Animated background elements */}
                <div className="absolute inset-0 overflow-hidden">
                    <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
                    <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-yellow-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
                    <div className="absolute top-40 left-40 w-80 h-80 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000"></div>
                </div>

                <div className="relative z-10 flex min-h-screen flex-col items-center justify-center p-6 lg:p-8">
                    <div className="w-full max-w-4xl mx-auto">
                        {/* Header */}
                        <div className="text-center mb-8">
                            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl mb-4 shadow-lg">
                                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                            </div>
                            <h1 className="text-4xl lg:text-5xl font-bold bg-gradient-to-r from-gray-900 via-purple-900 to-indigo-900 dark:from-white dark:via-purple-200 dark:to-indigo-200 bg-clip-text text-transparent mb-2">
                                {group.name}
                            </h1>
                            <p className="text-lg text-gray-600 dark:text-gray-300">
                                Created on {new Date(group.created_at).toLocaleDateString('en-US', {
                                    weekday: 'long',
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric'
                                })}
                            </p>
                        </div>

                        {/* Main Content Card */}
                        <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg rounded-3xl shadow-2xl border border-white/20 dark:border-gray-700/20 p-8 lg:p-12">
                            {/* Share Link Section */}
                            <div className="mb-8">
                                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center">
                                    <svg className="w-6 h-6 mr-2 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" />
                                    </svg>
                                    Share This Group
                                </h2>
                                <p className="text-gray-600 dark:text-gray-400 mb-4">
                                    Send this link to your friends so they can join the group
                                </p>
                                <div className="flex space-x-3">
                                    <div className="flex-1 relative">
                                        <input
                                            type="text"
                                            value={window.location.href}
                                            readOnly
                                            className="w-full px-4 py-4 bg-gray-50 dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white text-sm font-mono"
                                        />
                                        <div className="absolute inset-y-0 right-0 flex items-center pr-4">
                                            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" />
                                            </svg>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={copyShareLink}
                                        className={`px-6 py-4 rounded-xl font-semibold transition-all duration-200 flex items-center space-x-2 ${
                                            copied
                                                ? 'bg-green-500 hover:bg-green-600 text-white'
                                                : 'bg-indigo-500 hover:bg-indigo-600 text-white hover:scale-105'
                                        }`}
                                    >
                                        {copied ? (
                                            <>
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                </svg>
                                                <span>Copied!</span>
                                            </>
                                        ) : (
                                            <>
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                                </svg>
                                                <span>Copy</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>

                            {/* Members List Section */}
                            <div className="mb-8">
                                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center">
                                    <svg className="w-6 h-6 mr-2 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                    </svg>
                                    Group Members ({membersList.length})
                                </h2>

                                {membersList.length > 0 ? (
                                    <div className="space-y-3">
                                        {membersList.map((member) => (
                                            <div
                                                key={member.id}
                                                className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all duration-200 ${
                                                    currentMember?.id === member.id
                                                        ? 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-700'
                                                        : 'bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600'
                                                }`}
                                            >
                                                <div className="flex items-center space-x-3">
                                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm ${
                                                        currentMember?.id === member.id
                                                            ? 'bg-indigo-500 text-white'
                                                            : 'bg-gray-400 text-white'
                                                    }`}>
                                                        {member.display_name.charAt(0).toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <p className={`font-semibold ${
                                                            currentMember?.id === member.id
                                                                ? 'text-indigo-900 dark:text-indigo-100'
                                                                : 'text-gray-900 dark:text-white'
                                                        }`}>
                                                            {member.display_name}
                                                            {currentMember?.id === member.id && (
                                                                <span className="ml-2 text-xs bg-indigo-100 dark:bg-indigo-800 text-indigo-800 dark:text-indigo-200 px-2 py-1 rounded-full">
                                                                    You
                                                                </span>
                                                            )}
                                                        </p>
                                                        <p className="text-sm text-gray-500 dark:text-gray-400">
                                                            Joined {new Date(member.joined_at).toLocaleDateString('en-US', {
                                                                month: 'short',
                                                                day: 'numeric',
                                                                year: 'numeric',
                                                                hour: '2-digit',
                                                                minute: '2-digit'
                                                            })}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-8">
                                        <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full mb-4">
                                            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                            </svg>
                                        </div>
                                        <p className="text-gray-500 dark:text-gray-400">
                                            No members yet. Share the link to invite others!
                                        </p>
                                    </div>
                                )}
                            </div>

                            {/* Balances Section */}
                            {currentMember && (
                                <BalancesSection
                                    groupToken={group.share_token}
                                    members={membersList}
                                    currentMemberId={currentMember.id}
                                    refreshTrigger={balancesRefreshTrigger}
                                />
                            )}

                            {/* Expenses Section */}
                            {currentMember && (
                                <div className="mb-8 space-y-6">
                                    <ExpenseForm
                                        onSubmit={handleExpenseSubmit}
                                        isSubmitting={isSubmittingExpense}
                                    />
                                    <ExpenseList
                                        expenses={expenses}
                                        currentSessionId={currentMember.session_key || ''}
                                        onEdit={handleExpenseEdit}
                                        onDelete={handleExpenseDelete}
                                        isDeleting={isDeletingExpense}
                                    />
                                </div>
                            )}

                            {/* Group Management Section (Owner Only) */}
                            {isOwner && (
                                <div className="mb-8 p-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl">
                                    <h3 className="text-lg font-bold text-red-900 dark:text-red-200 mb-2 flex items-center">
                                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                                        </svg>
                                        Group Management
                                    </h3>
                                    <p className="text-red-700 dark:text-red-300 mb-4">
                                        You are the owner of this group. You can delete it at any time.
                                    </p>

                                    {!showDeleteConfirm ? (
                                        <button
                                            type="button"
                                            onClick={() => setShowDeleteConfirm(true)}
                                            className="bg-red-500 hover:bg-red-600 text-white px-6 py-3 rounded-xl font-semibold transition-all duration-200 hover:scale-105 flex items-center space-x-2"
                                        >
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                            </svg>
                                            <span>Delete Group</span>
                                        </button>
                                    ) : (
                                        <div className="space-y-4">
                                            <div className="bg-red-100 dark:bg-red-900/40 border border-red-300 dark:border-red-700 rounded-xl p-4">
                                                <p className="text-red-800 dark:text-red-200 font-semibold mb-2">
                                                    ⚠️ Are you sure you want to delete this group?
                                                </p>
                                                <p className="text-red-700 dark:text-red-300 text-sm">
                                                    This action cannot be undone. All group data will be permanently deleted.
                                                </p>
                                            </div>
                                            <div className="flex space-x-3">
                                                <button
                                                    type="button"
                                                    onClick={handleDelete}
                                                    disabled={processing}
                                                    className="flex-1 bg-red-500 hover:bg-red-600 text-white px-6 py-3 rounded-xl font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                                                >
                                                    {processing ? (
                                                        <>
                                                            <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                            </svg>
                                                            <span>Deleting...</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                            </svg>
                                                            <span>Yes, Delete</span>
                                                        </>
                                                    )}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setShowDeleteConfirm(false)}
                                                    className="flex-1 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-6 py-3 rounded-xl font-semibold hover:bg-gray-300 dark:hover:bg-gray-600 transition-all duration-200 flex items-center justify-center space-x-2"
                                                >
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                    </svg>
                                                    <span>Cancel</span>
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Action Buttons */}
                            <div className="flex flex-col sm:flex-row gap-4">
                                <a
                                    href="/"
                                    className="flex-1 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white px-6 py-4 rounded-xl font-semibold transition-all duration-200 hover:scale-105 flex items-center justify-center space-x-2"
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                    </svg>
                                    <span>Create New Group</span>
                                </a>
                                <a
                                    href="/"
                                    className="flex-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-6 py-4 rounded-xl font-semibold hover:bg-gray-200 dark:hover:bg-gray-600 transition-all duration-200 flex items-center justify-center space-x-2"
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                                    </svg>
                                    <span>Back to Home</span>
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
