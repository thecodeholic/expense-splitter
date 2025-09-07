<?php

namespace App\Http\Controllers;

use App\Models\Group;
use App\Models\Member;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Inertia\Inertia;

class GroupController extends Controller
{
    public function store(Request $request)
    {
        \Log::info('Group creation request received', [
            'name' => $request->name,
            'session_id' => $request->session()->getId(),
            'all_data' => $request->all()
        ]);

        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
        ]);

        if ($validator->fails()) {
            \Log::info('Validation failed', $validator->errors()->toArray());
            return back()->withErrors($validator)->withInput();
        }

        $group = Group::create([
            'name' => trim($request->name),
            'owner_session_id' => $request->session()->getId(),
        ]);

        $shareUrl = url("/groups/{$group->share_token}");

        \Log::info('Group created successfully', [
            'group_id' => $group->id,
            'share_url' => $shareUrl
        ]);

        return Inertia::render('welcome', [
            'success' => 'Group created successfully!',
            'share_url' => $shareUrl
        ]);
    }

    public function show($shareToken)
    {
        $group = Group::where('share_token', $shareToken)->firstOrFail();
        $sessionId = request()->session()->getId();

        // Check if current session is already a member
        $currentMember = Member::where('group_id', $group->id)
            ->where('session_key', $sessionId)
            ->first();

        // Get all members for display
        $members = $group->members()
            ->select('id', 'display_name', 'joined_at')
            ->orderBy('joined_at')
            ->get();

        return Inertia::render('Group', [
            'group' => $group,
            'isOwner' => $sessionId === $group->owner_session_id,
            'currentMember' => $currentMember ? array_merge($currentMember->toArray(), ['session_key' => $sessionId]) : null,
            'members' => $members,
        ]);
    }

    public function destroy($shareToken, Request $request)
    {
        $group = Group::where('share_token', $shareToken)->firstOrFail();

        if ($request->session()->getId() !== $group->owner_session_id) {
            return back()->withErrors(['error' => 'You are not authorized to delete this group.']);
        }

        $group->delete();

        return redirect('/')->with('success', 'Group deleted successfully!');
    }

    public function join($shareToken, Request $request)
    {
        $group = Group::where('share_token', $shareToken)->firstOrFail();
        $sessionId = $request->session()->getId();

        $validator = Validator::make($request->all(), [
            'display_name' => 'required|string|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        // Normalize display name (trim, collapse spaces, case-insensitive)
        $displayName = trim(preg_replace('/\s+/', ' ', $request->display_name));

        // Check if display name is already taken in this group (case-insensitive)
        $existingMember = Member::where('group_id', $group->id)
            ->whereRaw('LOWER(display_name) = ?', [strtolower($displayName)])
            ->first();

        if ($existingMember) {
            return response()->json(['errors' => ['display_name' => ['This name is already taken in this group.']]], 422);
        }

        // Check if this session already has a member in this group
        $existingSessionMember = Member::where('group_id', $group->id)
            ->where('session_key', $sessionId)
            ->first();

        if ($existingSessionMember) {
            // Update existing member's display name
            $existingSessionMember->update(['display_name' => $displayName]);
            return response()->json(['member' => $existingSessionMember->fresh()]);
        }

        // Create new member
        $member = Member::create([
            'group_id' => $group->id,
            'display_name' => $displayName,
            'session_key' => $sessionId,
            'joined_at' => now(),
        ]);

        return response()->json(['member' => $member]);
    }

    public function members($shareToken)
    {
        $group = Group::where('share_token', $shareToken)->firstOrFail();

        $members = $group->members()
            ->select('id', 'display_name', 'joined_at')
            ->orderBy('joined_at')
            ->get();

        return response()->json(['members' => $members]);
    }
}
