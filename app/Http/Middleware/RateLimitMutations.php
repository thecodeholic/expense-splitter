<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\RateLimiter;

class RateLimitMutations
{
    /**
     * Handle an incoming request.
     *
     * @param  \Illuminate\Http\Request  $request
     * @param  \Closure(\Illuminate\Http\Request): (\Illuminate\Http\Response|\Illuminate\Http\RedirectResponse)  $next
     * @return \Illuminate\Http\Response|\Illuminate\Http\RedirectResponse|\Illuminate\Http\JsonResponse
     */
    public function handle(Request $request, Closure $next)
    {
        $sessionId = $request->session()->getId();
        $key = 'mutations:' . $sessionId;

        // Rate limit: 10 mutations per minute per session
        $executed = RateLimiter::attempt(
            $key,
            10, // max attempts
            function () {
                // This callback is executed when the rate limit is not exceeded
            },
            60 // decay time in seconds
        );

        if (!$executed) {
            return response()->json([
                'error' => 'Too many requests. Please slow down.',
                'message' => 'You are making changes too quickly. Please wait a moment before trying again.'
            ], 429);
        }

        return $next($request);
    }
}
