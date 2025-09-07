<?php

namespace App\Http\Controllers;

use App\Models\Group;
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

        return Inertia::render('Group', [
            'group' => $group,
            'isOwner' => request()->session()->getId() === $group->owner_session_id,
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
}
