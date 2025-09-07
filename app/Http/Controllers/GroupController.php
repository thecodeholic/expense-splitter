<?php

namespace App\Http\Controllers;

use App\Models\Group;
use App\Models\Member;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Inertia\Inertia;

class GroupController extends Controller
{
    public function index(Request $request)
    {
        $sessionId = $request->session()->getId();

        // Get groups created by the user
        $createdGroups = Group::where('owner_session_id', $sessionId)
            ->withCount(['members', 'expenses'])
            ->get()
            ->map(function ($group) {
                return [
                    'id' => $group->id,
                    'name' => $group->name,
                    'share_token' => $group->share_token,
                    'created_at' => $group->created_at,
                    'members_count' => $group->members_count,
                    'expenses_count' => $group->expenses_count,
                    'share_url' => url("/groups/{$group->share_token}"),
                    'type' => 'created',
                    'is_owner' => true,
                ];
            });

        // Get groups where the user is a member (but not the owner)
        $joinedGroups = Group::whereHas('members', function ($query) use ($sessionId) {
                $query->where('session_key', $sessionId);
            })
            ->where('owner_session_id', '!=', $sessionId)
            ->withCount(['members', 'expenses'])
            ->get()
            ->map(function ($group) {
                return [
                    'id' => $group->id,
                    'name' => $group->name,
                    'share_token' => $group->share_token,
                    'created_at' => $group->created_at,
                    'members_count' => $group->members_count,
                    'expenses_count' => $group->expenses_count,
                    'share_url' => url("/groups/{$group->share_token}"),
                    'type' => 'joined',
                    'is_owner' => false,
                ];
            });

        // Combine and sort all groups by creation date
        $allGroups = $createdGroups->concat($joinedGroups)
            ->sortByDesc('created_at')
            ->values();

        return response()->json(['groups' => $allGroups]);
    }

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
            ->select('id', 'display_name', 'joined_at', 'session_key')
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
            return response()->json([
                'error' => 'Name already taken',
                'message' => 'This name is already taken in this group. Please choose a different name.',
                'errors' => ['display_name' => ['This name is already taken in this group.']]
            ], 422);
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
            ->select('id', 'display_name', 'joined_at', 'session_key')
            ->orderBy('joined_at')
            ->get();

        return response()->json(['members' => $members]);
    }

    public function balances($shareToken)
    {
        $group = Group::where('share_token', $shareToken)->firstOrFail();

        // Get all current members
        $members = $group->members()->get();

        if ($members->isEmpty()) {
            return response()->json([
                'balances' => [],
                'settlements' => []
            ]);
        }

        // Get all expenses for this group
        $expenses = $group->expenses()->get();

        // Calculate balances for each member
        $balances = [];
        $totalExpenses = $expenses->sum('amount');
        $memberCount = $members->count();
        $equalShare = $memberCount > 0 ? bcdiv($totalExpenses, $memberCount, 2) : '0.00';

        foreach ($members as $member) {
            // Calculate paid_total: sum of amounts where member is payer
            $paidTotal = $expenses->where('payer_member_id', $member->id)->sum('amount');

            // Calculate owed_total: equal share of all expenses
            $owedTotal = $equalShare;

            // Calculate net: paid_total - owed_total
            $net = bcsub($paidTotal, $owedTotal, 2);

            $balances[] = [
                'member_id' => $member->id,
                'name' => $member->display_name,
                'paid_total' => $paidTotal,
                'owed_total' => $owedTotal,
                'net' => $net,
            ];
        }

        // Calculate minimal settlements using greedy algorithm
        $settlements = $this->calculateMinimalSettlements($balances);

        return response()->json([
            'balances' => $balances,
            'settlements' => $settlements
        ]);
    }

    private function calculateMinimalSettlements($balances)
    {
        $settlements = [];

        // Separate positive and negative balances
        $creditors = array_filter($balances, function($balance) {
            return bccomp($balance['net'], '0', 2) > 0;
        });

        $debtors = array_filter($balances, function($balance) {
            return bccomp($balance['net'], '0', 2) < 0;
        });

        // Sort creditors by net amount (descending) and debtors by net amount (ascending)
        usort($creditors, function($a, $b) {
            return bccomp($b['net'], $a['net'], 2);
        });

        usort($debtors, function($a, $b) {
            return bccomp($a['net'], $b['net'], 2);
        });

        $creditorIndex = 0;
        $debtorIndex = 0;

        while ($creditorIndex < count($creditors) && $debtorIndex < count($debtors)) {
            $creditor = &$creditors[$creditorIndex];
            $debtor = &$debtors[$debtorIndex];

            // Calculate how much the debtor owes (absolute value of their negative net)
            $debtorOwed = bcmul($debtor['net'], '-1', 2);

            // Calculate how much the creditor is owed
            $creditorOwed = $creditor['net'];

            // The transfer amount is the minimum of what debtor owes and what creditor is owed
            $transferAmount = bccomp($debtorOwed, $creditorOwed, 2) <= 0 ? $debtorOwed : $creditorOwed;

            if (bccomp($transferAmount, '0', 2) > 0) {
                $settlements[] = [
                    'from_member_id' => $debtor['member_id'],
                    'to_member_id' => $creditor['member_id'],
                    'amount' => $transferAmount,
                ];

                // Update the balances
                $debtor['net'] = bcadd($debtor['net'], $transferAmount, 2);
                $creditor['net'] = bcsub($creditor['net'], $transferAmount, 2);
            }

            // Move to next creditor if current one is fully settled
            if (bccomp($creditor['net'], '0', 2) <= 0) {
                $creditorIndex++;
            }

            // Move to next debtor if current one is fully settled
            if (bccomp($debtor['net'], '0', 2) >= 0) {
                $debtorIndex++;
            }
        }

        return $settlements;
    }
}
