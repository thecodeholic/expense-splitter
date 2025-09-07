<?php

namespace App\Http\Controllers;

use App\Models\Expense;
use App\Models\Group;
use App\Models\Member;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class ExpenseController extends Controller
{
    public function index($shareToken)
    {
        $group = Group::where('share_token', $shareToken)->firstOrFail();

        $expenses = $group->expenses()
            ->with('payer:id,display_name')
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json(['expenses' => $expenses]);
    }

    public function store($shareToken, Request $request)
    {
        $group = Group::where('share_token', $shareToken)->firstOrFail();
        $sessionId = $request->session()->getId();

        // Ensure current session is a joined member
        $currentMember = Member::where('group_id', $group->id)
            ->where('session_key', $sessionId)
            ->first();

        if (!$currentMember) {
            return response()->json(['error' => 'You must be a member of this group to add expenses.'], 403);
        }

        $validator = Validator::make($request->all(), [
            'title' => 'required|string|max:255',
            'amount' => 'required|numeric|min:0.01',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $expense = Expense::create([
            'group_id' => $group->id,
            'payer_member_id' => $currentMember->id,
            'title' => trim($request->title),
            'amount' => $request->amount,
            'created_by_session' => $sessionId,
        ]);

        $expense->load('payer:id,display_name');

        return response()->json(['expense' => $expense], 201);
    }

    public function update($shareToken, $id, Request $request)
    {
        $group = Group::where('share_token', $shareToken)->firstOrFail();
        $sessionId = $request->session()->getId();

        $expense = Expense::where('id', $id)
            ->where('group_id', $group->id)
            ->firstOrFail();

        // Only allow editing if created by current session
        if ($expense->created_by_session !== $sessionId) {
            return response()->json(['error' => 'You can only edit your own expenses.'], 403);
        }

        $validator = Validator::make($request->all(), [
            'title' => 'required|string|max:255',
            'amount' => 'required|numeric|min:0.01',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $expense->update([
            'title' => trim($request->title),
            'amount' => $request->amount,
        ]);

        $expense->load('payer:id,display_name');

        return response()->json(['expense' => $expense]);
    }

    public function destroy($shareToken, $id, Request $request)
    {
        $group = Group::where('share_token', $shareToken)->firstOrFail();
        $sessionId = $request->session()->getId();

        $expense = Expense::where('id', $id)
            ->where('group_id', $group->id)
            ->firstOrFail();

        // Only allow deletion if created by current session
        if ($expense->created_by_session !== $sessionId) {
            return response()->json(['error' => 'You can only delete your own expenses.'], 403);
        }

        $expense->delete();

        return response()->json(['message' => 'Expense deleted successfully.']);
    }
}
