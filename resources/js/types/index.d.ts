export interface Auth {
    user: User;
}

export interface SharedData {
    name: string;
    quote: { message: string; author: string };
    auth: Auth;
    [key: string]: unknown;
}

export interface User {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    email_verified_at: string | null;
    created_at: string;
    updated_at: string;
    [key: string]: unknown; // This allows for additional properties...
}

export interface Member {
    id: number;
    display_name: string;
    joined_at: string;
    group_id?: number;
    session_key?: string;
}

export interface Expense {
    id: number;
    group_id: number;
    payer_member_id: number;
    title: string;
    amount: number | string;
    created_by_session: string;
    created_at: string;
    updated_at: string;
    payer?: {
        id: number;
        display_name: string;
    };
}

export interface Balance {
    member_id: number;
    name: string;
    paid_total: number | string;
    owed_total: number | string;
    net: number | string;
}

export interface Settlement {
    from_member_id: number;
    to_member_id: number;
    amount: number | string;
}

export interface BalancesResponse {
    balances: Balance[];
    settlements: Settlement[];
}

export interface UserGroup {
    id: number;
    name: string;
    share_token: string;
    created_at: string;
    members_count: number;
    expenses_count: number;
    share_url: string;
    type: 'created' | 'joined';
    is_owner: boolean;
}
