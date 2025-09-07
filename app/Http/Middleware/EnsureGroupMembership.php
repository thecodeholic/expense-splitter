<?php

namespace App\Http\Middleware;

use App\Models\Group;
use App\Models\Member;
use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EnsureGroupMembership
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
        $shareToken = $request->route('shareToken');
        $sessionId = $request->session()->getId();

        // Find the group
        $group = Group::where('share_token', $shareToken)->first();

        if (!$group) {
            return response()->json([
                'error' => 'Group not found',
                'message' => 'The requested group could not be found.'
            ], 404);
        }

        // Check if user is the owner (owners can always perform mutations)
        if ($sessionId === $group->owner_session_id) {
            return $next($request);
        }

        // Check if user is a member of the group
        $member = Member::where('group_id', $group->id)
            ->where('session_key', $sessionId)
            ->first();

        if (!$member) {
            return response()->json([
                'error' => 'Access denied',
                'message' => 'You must be a member of this group to perform this action. Please join the group first.',
                'requires_join' => true
            ], 403);
        }

        // Add member info to request for use in controllers
        $request->merge(['current_member' => $member]);

        return $next($request);
    }
}
