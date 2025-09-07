import { Head, useForm } from '@inertiajs/react';
import React, { useState, useEffect } from 'react';
import { Member, Expense, Balance, Settlement, BalancesResponse } from '../types';
import ExpenseForm from '../components/ExpenseForm';
import ExpenseList from '../components/ExpenseList';
import BalancesSection from '../components/BalancesSection';
import sessionManager from '../lib/sessionManager';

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
    const [actionError, setActionError] = useState('');
    const [showActionError, setShowActionError] = useState(false);
    const [membersList, setMembersList] = useState(members);
    const [currentMemberState, setCurrentMemberState] = useState<Member | null>(currentMember);
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [balances, setBalances] = useState<Balance[]>([]);
    const [settlements, setSettlements] = useState<Settlement[]>([]);
    const [isSubmittingExpense, setIsSubmittingExpense] = useState(false);
    const [isDeletingExpense, setIsDeletingExpense] = useState<number | null>(null);
    const [balancesRefreshTrigger, setBalancesRefreshTrigger] = useState(0);
    const [loading, setLoading] = useState(true);
    const [expensesSortBy, setExpensesSortBy] = useState<'date' | 'amount'>('date');
    const [expensesSortOrder, setExpensesSortOrder] = useState<'asc' | 'desc'>('desc');
    const { delete: destroy, processing } = useForm();

    // Load all data on component mount
    useEffect(() => {
        loadAllData();
    }, []);

    // Initialize session manager and check local storage
    useEffect(() => {
        // Store current member info in session manager if available
        if (currentMember) {
            sessionManager.setGroupMember(group.share_token, currentMember.display_name, currentMember.joined_at);
            // Sync currentMemberState with currentMember prop on page load
            setCurrentMemberState(currentMember);
        } else {
            // Clear any stale local storage data if user is not a member
            sessionManager.removeGroupMember(group.share_token);
            setCurrentMemberState(null);
        }
    }, [currentMember, group.share_token]);

    const loadAllData = async () => {
        setLoading(true);
        try {
            // Load expenses, members, and balances in parallel
            const [expensesResponse, membersResponse, balancesResponse] = await Promise.all([
                fetch(`/groups/${group.share_token}/expenses`),
                fetch(`/groups/${group.share_token}/members`),
                fetch(`/groups/${group.share_token}/balances`)
            ]);

            const [expensesData, membersData, balancesData] = await Promise.all([
                expensesResponse.json(),
                membersResponse.json(),
                balancesResponse.json()
            ]);

            if (expensesResponse.ok) {
                setExpenses(expensesData.expenses);
            }
            if (membersResponse.ok) {
                setMembersList(membersData.members);

                // Only update currentMemberState if we don't already have one from props
                // This prevents overriding the currentMember prop on page refresh
                if (!currentMemberState) {
                    const sessionId = sessionManager.getSessionId();
                    const currentMemberFromList = membersData.members.find((member: Member) =>
                        member.session_key === sessionId
                    );

                    if (currentMemberFromList) {
                        setCurrentMemberState(currentMemberFromList);
                    }
                }
            }
            if (balancesResponse.ok) {
                setBalances(balancesData.balances);
                setSettlements(balancesData.settlements);
            }
        } catch (error) {
            console.error('Error loading data:', error);
        } finally {
            setLoading(false);
        }
    };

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
        // Reload balances data
        loadAllData();
    };

    const sortedExpenses = React.useMemo(() => {
        const sorted = [...expenses].sort((a, b) => {
            if (expensesSortBy === 'date') {
                const dateA = new Date(a.created_at).getTime();
                const dateB = new Date(b.created_at).getTime();
                return expensesSortOrder === 'asc' ? dateA - dateB : dateB - dateA;
            } else {
                const amountA = Number(a.amount);
                const amountB = Number(b.amount);
                return expensesSortOrder === 'asc' ? amountA - amountB : amountB - amountA;
            }
        });
        return sorted;
    }, [expenses, expensesSortBy, expensesSortOrder]);

    const handleSortChange = (sortBy: 'date' | 'amount') => {
        if (sortBy === expensesSortBy) {
            setExpensesSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
        } else {
            setExpensesSortBy(sortBy);
            setExpensesSortOrder('desc');
        }
    };

    // Helper function to check if user can perform actions
    const canPerformAction = (): boolean => {
        return currentMemberState !== null || isOwner;
    };

    // Helper function to show action error
    const showActionErrorModal = (message: string) => {
        setActionError(message);
        setShowActionError(true);
    };

    // Helper function to handle API errors
    const handleApiError = (error: any, defaultMessage: string) => {
        if (error?.requires_join) {
            setShowJoinModal(true);
        } else if (error?.message) {
            showActionErrorModal(error.message);
        } else {
            showActionErrorModal(defaultMessage);
        }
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
                // Store member info in session manager
                sessionManager.setGroupMember(group.share_token, displayName, new Date().toISOString());

                // Immediately update the current member state
                const newMember: Member = {
                    id: data.member.id,
                    display_name: displayName,
                    session_key: sessionManager.getSessionId(),
                    joined_at: new Date().toISOString(),
                    group_id: group.id
                };
                setCurrentMemberState(newMember);

                // Reload all data to get updated member information
                loadAllData();
            } else {
                if (data.error === 'Name already taken') {
                    setJoinError(data.message || 'This name is already taken in this group.');
                } else {
                    setJoinError(data.message || 'Failed to join group. Please try again.');
                }
            }
        } catch (error) {
            setJoinError('Failed to join group. Please try again.');
        } finally {
            setIsJoining(false);
        }
    };

    const handleExpenseSubmit = async (data: { title: string; amount: number }) => {
        // Check if user can perform this action
        if (!canPerformAction()) {
            setShowJoinModal(true);
            return;
        }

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
                loadAllData(); // Refresh all data when expense is added
            } else {
                if (response.status === 403) {
                    handleApiError(result, 'You must be a member of this group to add expenses.');
                } else if (response.status === 429) {
                    handleApiError(result, 'You are making changes too quickly. Please wait a moment.');
                } else {
                    handleApiError(result, 'Failed to add expense. Please try again.');
                }
            }
        } catch (error) {
            handleApiError(error, 'Failed to add expense. Please try again.');
        } finally {
            setIsSubmittingExpense(false);
        }
    };

    const handleExpenseEdit = async (expense: Expense) => {
        // Check if user can perform this action
        if (!canPerformAction()) {
            setShowJoinModal(true);
            return;
        }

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
                loadAllData(); // Refresh all data when expense is edited
            } else {
                if (response.status === 403) {
                    handleApiError(result, 'You can only edit expenses that you created.');
                } else if (response.status === 429) {
                    handleApiError(result, 'You are making changes too quickly. Please wait a moment.');
                } else {
                    handleApiError(result, 'Failed to update expense. Please try again.');
                }
            }
        } catch (error) {
            handleApiError(error, 'Failed to update expense. Please try again.');
        }
    };

    const handleExpenseDelete = async (expenseId: number) => {
        // Check if user can perform this action
        if (!canPerformAction()) {
            setShowJoinModal(true);
            return;
        }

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
                loadAllData(); // Refresh all data when expense is deleted
            } else {
                const result = await response.json();
                if (response.status === 403) {
                    handleApiError(result, 'You can only delete expenses that you created.');
                } else if (response.status === 429) {
                    handleApiError(result, 'You are making changes too quickly. Please wait a moment.');
                } else {
                    handleApiError(result, 'Failed to delete expense. Please try again.');
                }
            }
        } catch (error) {
            handleApiError(error, 'Failed to delete expense. Please try again.');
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

            {/* Action Error Modal */}
            {showActionError && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-8">
                        <div className="text-center mb-6">
                            <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 dark:bg-red-900/20 rounded-2xl mb-4">
                                <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                                </svg>
                            </div>
                            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                                Action Failed
                            </h2>
                            <p className="text-gray-600 dark:text-gray-400">
                                {actionError}
                            </p>
                        </div>

                        <div className="flex space-x-3">
                            <button
                                onClick={() => setShowActionError(false)}
                                className="flex-1 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-6 py-3 rounded-xl font-semibold hover:bg-gray-300 dark:hover:bg-gray-600 transition-all duration-200 flex items-center justify-center space-x-2"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                                <span>Close</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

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
                            {loading ? (
                                <div className="flex items-center justify-center py-12">
                                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div>
                                    <span className="ml-4 text-gray-600 dark:text-gray-400">Loading group data...</span>
                                </div>
                            ) : (
                                <div className="space-y-8">
                                    {/* Share Link Section */}
                                    <div>
                                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center">
                                            <svg className="w-6 h-6 mr-2 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" />
                                            </svg>
                                            Share This Group
                                        </h2>
                                        <p className="text-gray-600 dark:text-gray-400 mb-4">
                                            Send this link to your friends so they can view and join the group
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
                                    <div>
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
                                                    currentMemberState?.id === member.id
                                                        ? 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-700'
                                                        : 'bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600'
                                                }`}
                                            >
                                                <div className="flex items-center space-x-3">
                                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm ${
                                                        currentMemberState?.id === member.id
                                                            ? 'bg-indigo-500 text-white'
                                                            : 'bg-gray-400 text-white'
                                                    }`}>
                                                        {member.display_name.charAt(0).toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <p className={`font-semibold ${
                                                            currentMemberState?.id === member.id
                                                                ? 'text-indigo-900 dark:text-indigo-100'
                                                                : 'text-gray-900 dark:text-white'
                                                        }`}>
                                                            {member.display_name}
                                                            {currentMemberState?.id === member.id && (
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
                                    <div>
                                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center">
                                            <svg className="w-6 h-6 mr-2 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                                            </svg>
                                            Balances & Settlements
                                        </h2>

                                        {balances.length > 0 ? (
                                            <div className="space-y-6">
                                                {/* Member Balances */}
                                                <div>
                                                    <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-3">Member Balances</h3>
                                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                                        {balances.map((balance) => (
                                                            <div
                                                                key={balance.member_id}
                                                                className={`p-4 rounded-xl border-2 ${
                                                                    currentMemberState?.id === balance.member_id
                                                                        ? 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-700'
                                                                        : 'bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600'
                                                                }`}
                                                            >
                                                                <div className="flex items-center justify-between">
                                                                    <div>
                                                                        <p className={`font-semibold ${
                                                                            currentMemberState?.id === balance.member_id
                                                                                ? 'text-indigo-900 dark:text-indigo-100'
                                                                                : 'text-gray-900 dark:text-white'
                                                                        }`}>
                                                                            {balance.name}
                                                                            {currentMemberState?.id === balance.member_id && (
                                                                                <span className="ml-2 text-xs bg-indigo-100 dark:bg-indigo-800 text-indigo-800 dark:text-indigo-200 px-2 py-1 rounded-full">
                                                                                    You
                                                                                </span>
                                                                            )}
                                                                        </p>
                                                                        <p className="text-sm text-gray-500 dark:text-gray-400">
                                                                            Paid: ${Number(balance.paid_total).toFixed(2)} | Owed: ${Number(balance.owed_total).toFixed(2)}
                                                                        </p>
                                                                    </div>
                                                                    <div className={`text-lg font-bold ${
                                                                        Number(balance.net) > 0
                                                                            ? 'text-green-600 dark:text-green-400'
                                                                            : Number(balance.net) < 0
                                                                            ? 'text-red-600 dark:text-red-400'
                                                                            : 'text-gray-600 dark:text-gray-400'
                                                                    }`}>
                                                                        {Number(balance.net) > 0 ? '+' : ''}${Number(balance.net).toFixed(2)}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>

                                                {/* Settlement Suggestions */}
                                                {settlements.length > 0 && (
                                                    <div>
                                                        <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-3">Settlement Suggestions</h3>
                                                        <div className="space-y-3">
                                                            {settlements.map((settlement, index) => {
                                                                const fromMember = membersList.find(m => m.id === settlement.from_member_id);
                                                                const toMember = membersList.find(m => m.id === settlement.to_member_id);
                                                                return (
                                                                    <div key={index} className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-xl">
                                                                        <div className="flex items-center justify-between">
                                                                            <div className="flex items-center space-x-3">
                                                                                <div className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-semibold">
                                                                                    {fromMember?.display_name.charAt(0).toUpperCase()}
                                                                                </div>
                                                                                <span className="text-gray-700 dark:text-gray-300">
                                                                                    <span className="font-semibold">{fromMember?.display_name}</span> owes
                                                                                </span>
                                                                                <div className="w-8 h-8 bg-green-500 text-white rounded-full flex items-center justify-center text-sm font-semibold">
                                                                                    {toMember?.display_name.charAt(0).toUpperCase()}
                                                                                </div>
                                                                                <span className="font-semibold text-gray-700 dark:text-gray-300">{toMember?.display_name}</span>
                                                                            </div>
                                                                            <span className="text-lg font-bold text-blue-600 dark:text-blue-400">
                                                                                ${Number(settlement.amount).toFixed(2)}
                                                                            </span>
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="text-center py-8">
                                                <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full mb-4">
                                                    <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                                                    </svg>
                                                </div>
                                                <p className="text-gray-500 dark:text-gray-400">
                                                    No expenses yet. Add some expenses to see balances.
                                                </p>
                                            </div>
                                        )}
                                    </div>

                                    {/* Expenses Section */}
                                    <div>
                                        <div className="flex items-center justify-between mb-4">
                                            <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center">
                                                <svg className="w-6 h-6 mr-2 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                </svg>
                                                Expenses ({expenses.length})
                                            </h2>

                                            {/* Sort Controls */}
                                            <div className="flex items-center space-x-2">
                                                <span className="text-sm text-gray-600 dark:text-gray-400">Sort by:</span>
                                                <button
                                                    onClick={() => handleSortChange('date')}
                                                    className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                                                        expensesSortBy === 'date'
                                                            ? 'bg-indigo-500 text-white'
                                                            : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
                                                    }`}
                                                >
                                                    Date {expensesSortBy === 'date' && (expensesSortOrder === 'asc' ? '↑' : '↓')}
                                                </button>
                                                <button
                                                    onClick={() => handleSortChange('amount')}
                                                    className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                                                        expensesSortBy === 'amount'
                                                            ? 'bg-indigo-500 text-white'
                                                            : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
                                                    }`}
                                                >
                                                    Amount {expensesSortBy === 'amount' && (expensesSortOrder === 'asc' ? '↑' : '↓')}
                                                </button>
                                            </div>
                                        </div>

                                        {/* Add Expense Form - Only show if user is a member */}
                                        {currentMemberState && (
                                            <div className="mb-6">
                                                <ExpenseForm
                                                    onSubmit={handleExpenseSubmit}
                                                    isSubmitting={isSubmittingExpense}
                                                />
                                            </div>
                                        )}

                                        {/* Expenses List */}
                                        {sortedExpenses.length > 0 ? (
                                            <div className="space-y-3">
                                                {sortedExpenses.map((expense) => (
                                                    <div
                                                        key={expense.id}
                                                        className="p-4 border-2 border-gray-200 dark:border-gray-600 rounded-xl hover:border-gray-300 dark:hover:border-gray-500 transition-colors"
                                                    >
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
                                                                {/* Edit/Delete buttons - Only show if user is a member and created this expense */}
                                                                {currentMemberState && expense.created_by_session === currentMemberState.session_key && (
                                                                    <div className="flex space-x-1">
                                                                        <button
                                                                            onClick={() => {
                                                                                // Handle edit - you can implement inline editing here
                                                                                console.log('Edit expense:', expense.id);
                                                                            }}
                                                                            className="p-2 text-gray-400 hover:text-blue-500 transition-colors"
                                                                            title="Edit expense"
                                                                        >
                                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                                            </svg>
                                                                        </button>
                                                                        <button
                                                                            onClick={() => handleExpenseDelete(expense.id)}
                                                                            disabled={isDeletingExpense === expense.id}
                                                                            className="p-2 text-gray-400 hover:text-red-500 transition-colors disabled:opacity-50"
                                                                            title="Delete expense"
                                                                        >
                                                                            {isDeletingExpense === expense.id ? (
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
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="text-center py-8">
                                                <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full mb-4">
                                                    <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                    </svg>
                                                </div>
                                                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                                                    No expenses yet
                                                </h3>
                                                <p className="text-gray-500 dark:text-gray-400">
                                                    {currentMemberState
                                                        ? 'Start by adding your first expense to track shared costs.'
                                                        : 'Join the group to add expenses and track shared costs.'
                                                    }
                                                </p>
                                            </div>
                                        )}
                                    </div>

                                    {/* Group Management Section (Owner Only) */}
                                    {isOwner && (
                                        <div className="p-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl">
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

                                    {/* Join Group Button - Show if not a member */}
                                    {!currentMemberState && (
                                        <div className="text-center py-8">
                                            <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-100 dark:bg-indigo-900/20 rounded-full mb-4">
                                                <svg className="w-8 h-8 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                                </svg>
                                            </div>
                                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                                                Want to add expenses?
                                            </h3>
                                            <p className="text-gray-500 dark:text-gray-400 mb-4">
                                                Join the group to add, edit, and manage expenses.
                                            </p>
                                            <button
                                                onClick={() => setShowJoinModal(true)}
                                                className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white px-6 py-3 rounded-xl font-semibold transition-all duration-200 hover:scale-105 flex items-center space-x-2 mx-auto"
                                            >
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                                </svg>
                                                <span>Join Group</span>
                                            </button>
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
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
