"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { getCurrentUser } from "@/lib/auth";
import { Navbar } from "@/components/navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Users, PhoneCall, CheckCircle, Clock } from "lucide-react";
import type { Profile, Call } from "@/lib/types";

export default function ManagerDashboard() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [calls, setCalls] = useState<Call[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewCall, setReviewCall] = useState<Call | null>(null);
  const [score, setScore] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  useEffect(() => {
    async function load() {
      const user = await getCurrentUser();
      if (!user || user.role !== "manager") {
        router.push("/login");
        return;
      }
      setProfile(user);

      const { data } = await supabase
        .from("calls")
        .select("*, profiles(*)")
        .order("created_at", { ascending: false });

      setCalls(data || []);
      setLoading(false);
    }
    load();
  }, [router]);

  async function handleReview() {
    if (!reviewCall || !score) return;
    setSubmitting(true);

    await supabase
      .from("calls")
      .update({
        score: parseInt(score),
        manager_notes: notes || null,
        status: "reviewed",
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", reviewCall.id);

    setCalls((prev) =>
      prev.map((c) =>
        c.id === reviewCall.id
          ? { ...c, score: parseInt(score), manager_notes: notes, status: "reviewed" as const, reviewed_at: new Date().toISOString() }
          : c
      )
    );

    setReviewCall(null);
    setScore("");
    setNotes("");
    setSubmitting(false);
  }

  const pendingCalls = calls.filter((c) => c.status === "pending");
  const reviewedCalls = calls.filter((c) => c.status === "reviewed");

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar profile={profile} />
      <div className="mx-auto max-w-7xl p-6">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-bold">Manager Dashboard</h1>
          <Button onClick={() => router.push("/manager/teams")}>
            <Users className="mr-2 h-4 w-4" />
            Manage Team
          </Button>
        </div>

        <div className="mb-8 grid gap-4 md:grid-cols-3">
          <Card>
            <CardContent className="flex items-center gap-4 pt-6">
              <div className="rounded-full bg-blue-100 p-3">
                <PhoneCall className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Calls</p>
                <p className="text-2xl font-bold">{calls.length}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-4 pt-6">
              <div className="rounded-full bg-yellow-100 p-3">
                <Clock className="h-5 w-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Pending Review</p>
                <p className="text-2xl font-bold">{pendingCalls.length}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-4 pt-6">
              <div className="rounded-full bg-green-100 p-3">
                <CheckCircle className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Reviewed</p>
                <p className="text-2xl font-bold">{reviewedCalls.length}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Calls</CardTitle>
          </CardHeader>
          <CardContent>
            {calls.length === 0 ? (
              <p className="py-8 text-center text-gray-500">No calls uploaded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left">
                      <th className="pb-3 font-medium">Team Member</th>
                      <th className="pb-3 font-medium">Order ID</th>
                      <th className="pb-3 font-medium">File</th>
                      <th className="pb-3 font-medium">Date</th>
                      <th className="pb-3 font-medium">Status</th>
                      <th className="pb-3 font-medium">Score</th>
                      <th className="pb-3 font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {calls.map((call) => (
                      <tr key={call.id} className="border-b">
                        <td className="py-3">{call.profiles?.full_name || "Unknown"}</td>
                        <td className="py-3 font-mono">{call.order_id}</td>
                        <td className="py-3">
                          <a
                            href={call.file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline"
                          >
                            {call.file_name}
                          </a>
                        </td>
                        <td className="py-3">
                          {new Date(call.created_at).toLocaleDateString()}
                        </td>
                        <td className="py-3">
                          <Badge variant={call.status === "reviewed" ? "default" : "secondary"}>
                            {call.status}
                          </Badge>
                        </td>
                        <td className="py-3">
                          {call.score !== null ? (
                            <span className="font-semibold">{call.score}/10</span>
                          ) : (
                            "-"
                          )}
                        </td>
                        <td className="py-3">
                          <Button
                            size="sm"
                            variant={call.status === "reviewed" ? "outline" : "default"}
                            onClick={() => {
                              setReviewCall(call);
                              setScore(call.score?.toString() || "");
                              setNotes(call.manager_notes || "");
                            }}
                          >
                            {call.status === "reviewed" ? "Edit" : "Review"}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={!!reviewCall} onOpenChange={() => setReviewCall(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Review Call</DialogTitle>
            </DialogHeader>
            {reviewCall && (
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-500">Team Member</p>
                  <p className="font-medium">{reviewCall.profiles?.full_name}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Order ID</p>
                  <p className="font-mono">{reviewCall.order_id}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Audio</p>
                  <audio controls className="mt-1 w-full">
                    <source src={reviewCall.file_url} />
                  </audio>
                </div>
                <div>
                  <p className="mb-1 text-sm text-gray-500">Score (0-10)</p>
                  <Select value={score} onValueChange={(v) => setScore(v ?? "")}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select score" />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 11 }, (_, i) => (
                        <SelectItem key={i} value={i.toString()}>
                          {i}/10
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <p className="mb-1 text-sm text-gray-500">Notes (optional)</p>
                  <Textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Add review notes..."
                  />
                </div>
                <Button
                  className="w-full"
                  onClick={handleReview}
                  disabled={!score || submitting}
                >
                  {submitting ? "Submitting..." : "Submit Review"}
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
