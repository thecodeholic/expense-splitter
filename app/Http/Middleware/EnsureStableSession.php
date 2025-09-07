<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Session;

class EnsureStableSession
{
    /**
     * Handle an incoming request.
     *
     * @param  \Illuminate\Http\Request  $request
     * @param  \Closure(\Illuminate\Http\Request): (\Illuminate\Http\Response|\Illuminate\Http\RedirectResponse)  $next
     * @return \Illuminate\Http\Response|\Illuminate\Http\RedirectResponse
     */
    public function handle(Request $request, Closure $next)
    {
        // Ensure session is started and has a stable ID
        if (!$request->hasSession()) {
            $request->setLaravelSession(
                app('session.store')
            );
        }

        // Force session to start if it hasn't already
        if (!$request->session()->isStarted()) {
            $request->session()->start();
        }

        // Ensure session ID is stable by regenerating only if needed
        $sessionId = $request->session()->getId();

        // Store session ID in a custom cookie for client-side access
        if (!$request->cookie('expense_splitter_session_id')) {
            $response = $next($request);
            return $response->cookie('expense_splitter_session_id', $sessionId, 60 * 24 * 30); // 30 days
        }

        return $next($request);
    }
}
