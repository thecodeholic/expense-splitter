/**
 * Session and local storage management utilities
 */

interface GroupSessionData {
    sessionId: string;
    memberName: string;
    joinedAt: string;
}

class SessionManager {
    private static instance: SessionManager;
    private sessionId: string | null = null;
    private groupSessions: Map<string, GroupSessionData> = new Map();

    private constructor() {
        this.loadFromStorage();
    }

    public static getInstance(): SessionManager {
        if (!SessionManager.instance) {
            SessionManager.instance = new SessionManager();
        }
        return SessionManager.instance;
    }

    /**
     * Get or create a stable session ID
     */
    public getSessionId(): string {
        if (!this.sessionId) {
            // Try to get from cookie first
            const cookieSessionId = this.getCookie('expense_splitter_session_id');
            if (cookieSessionId) {
                this.sessionId = cookieSessionId;
            } else {
                // Generate a new session ID
                this.sessionId = this.generateSessionId();
            }
            this.saveToStorage();
        }
        return this.sessionId;
    }

    /**
     * Store member information for a specific group
     */
    public setGroupMember(groupToken: string, memberName: string, joinedAt: string): void {
        const sessionData: GroupSessionData = {
            sessionId: this.getSessionId(),
            memberName,
            joinedAt
        };

        this.groupSessions.set(groupToken, sessionData);
        this.saveToStorage();
    }

    /**
     * Get member information for a specific group
     */
    public getGroupMember(groupToken: string): GroupSessionData | null {
        return this.groupSessions.get(groupToken) || null;
    }

    /**
     * Check if user is a member of a specific group
     */
    public isGroupMember(groupToken: string): boolean {
        return this.groupSessions.has(groupToken);
    }

    /**
     * Remove member information for a specific group
     */
    public removeGroupMember(groupToken: string): void {
        this.groupSessions.delete(groupToken);
        this.saveToStorage();
    }

    /**
     * Get all group memberships
     */
    public getAllGroupMemberships(): Map<string, GroupSessionData> {
        return new Map(this.groupSessions);
    }

    /**
     * Clear all stored data
     */
    public clearAll(): void {
        this.sessionId = null;
        this.groupSessions.clear();
        localStorage.removeItem('expense_splitter_sessions');
        this.deleteCookie('expense_splitter_session_id');
    }

    private generateSessionId(): string {
        return 'sess_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now().toString(36);
    }

    private getCookie(name: string): string | null {
        const value = `; ${document.cookie}`;
        const parts = value.split(`; ${name}=`);
        if (parts.length === 2) {
            return parts.pop()?.split(';').shift() || null;
        }
        return null;
    }

    private deleteCookie(name: string): void {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
    }

    private loadFromStorage(): void {
        try {
            const stored = localStorage.getItem('expense_splitter_sessions');
            if (stored) {
                const data = JSON.parse(stored);
                this.sessionId = data.sessionId || null;

                if (data.groupSessions) {
                    this.groupSessions = new Map(Object.entries(data.groupSessions));
                }
            }
        } catch (error) {
            console.warn('Failed to load session data from storage:', error);
        }
    }

    private saveToStorage(): void {
        try {
            const data = {
                sessionId: this.sessionId,
                groupSessions: Object.fromEntries(this.groupSessions)
            };
            localStorage.setItem('expense_splitter_sessions', JSON.stringify(data));
        } catch (error) {
            console.warn('Failed to save session data to storage:', error);
        }
    }
}

export default SessionManager.getInstance();
