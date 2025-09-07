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
