"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { getCurrentUser } from "@/lib/auth";
import { Navbar } from "@/components/navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Upload, FileAudio, Star } from "lucide-react";
import type { Profile, Call } from "@/lib/types";

export default function TeamDashboard() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [calls, setCalls] = useState<Call[]>([]);
  const [loading, setLoading] = useState(true);
  const [orderId, setOrderId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    async function load() {
      const user = await getCurrentUser();
      if (!user || user.role !== "team") {
        router.push("/login");
        return;
      }
      setProfile(user);

      const { data } = await supabase
        .from("calls")
        .select("*")
        .eq("uploaded_by", user.id)
        .order("created_at", { ascending: false });

      setCalls(data || []);
      setLoading(false);
    }
    load();
  }, [router]);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !profile) return;
    setUploading(true);
    setError("");
    setSuccess("");

    const fileExt = file.name.split(".").pop();
    const fileName = `${profile.id}/${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from("calls")
      .upload(fileName, file);

    if (uploadError) {
      setError("Upload failed: " + uploadError.message);
      setUploading(false);
      return;
    }

    const { data: urlData } = supabase.storage
      .from("calls")
      .getPublicUrl(fileName);

    const { error: dbError } = await supabase.from("calls").insert({
      uploaded_by: profile.id,
      order_id: orderId,
      file_url: urlData.publicUrl,
      file_name: file.name,
      status: "pending",
    });

    if (dbError) {
      setError("Failed to save: " + dbError.message);
      setUploading(false);
      return;
    }

    const { data: refreshed } = await supabase
      .from("calls")
      .select("*")
      .eq("uploaded_by", profile.id)
      .order("created_at", { ascending: false });

    setCalls(refreshed || []);
    setOrderId("");
    setFile(null);
    if (fileRef.current) fileRef.current.value = "";
    setSuccess("Call uploaded successfully!");
    setUploading(false);
  }

  const avgScore = calls.filter((c) => c.score !== null).length > 0
    ? (calls.filter((c) => c.score !== null).reduce((sum, c) => sum + (c.score || 0), 0) /
      calls.filter((c) => c.score !== null).length).toFixed(1)
    : "-";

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
      <div className="mx-auto max-w-4xl p-6">
        <h1 className="mb-6 text-2xl font-bold">My Dashboard</h1>

        <div className="mb-8 grid gap-4 md:grid-cols-3">
          <Card>
            <CardContent className="flex items-center gap-4 pt-6">
              <div className="rounded-full bg-blue-100 p-3">
                <FileAudio className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">My Calls</p>
                <p className="text-2xl font-bold">{calls.length}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-4 pt-6">
              <div className="rounded-full bg-green-100 p-3">
                <Star className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Avg Score</p>
                <p className="text-2xl font-bold">{avgScore}/10</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-4 pt-6">
              <div className="rounded-full bg-yellow-100 p-3">
                <Upload className="h-5 w-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Pending</p>
                <p className="text-2xl font-bold">
                  {calls.filter((c) => c.status === "pending").length}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Upload New Call</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpload} className="space-y-4">
              {error && (
                <div className="rounded-md bg-red-50 p-3 text-sm text-red-600">{error}</div>
              )}
              {success && (
                <div className="rounded-md bg-green-50 p-3 text-sm text-green-600">{success}</div>
              )}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="orderId">Order ID</Label>
                  <Input
                    id="orderId"
                    value={orderId}
                    onChange={(e) => setOrderId(e.target.value)}
                    placeholder="e.g. ORD-12345"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="file">Audio File</Label>
                  <Input
                    id="file"
                    type="file"
                    ref={fileRef}
                    accept="audio/*"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    required
                  />
                </div>
              </div>
              <Button type="submit" disabled={uploading || !file}>
                <Upload className="mr-2 h-4 w-4" />
                {uploading ? "Uploading..." : "Upload Call"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>My Calls & Scores</CardTitle>
          </CardHeader>
          <CardContent>
            {calls.length === 0 ? (
              <p className="py-8 text-center text-gray-500">
                No calls uploaded yet. Upload your first call above.
              </p>
            ) : (
              <div className="space-y-3">
                {calls.map((call) => (
                  <div
                    key={call.id}
                    className="flex items-center justify-between rounded-lg border p-4"
                  >
                    <div className="flex items-center gap-4">
                      <FileAudio className="h-5 w-5 text-gray-400" />
                      <div>
                        <p className="font-medium">Order: {call.order_id}</p>
                        <p className="text-sm text-gray-500">
                          {new Date(call.created_at).toLocaleDateString()} • {call.file_name}
                        </p>
                        {call.manager_notes && (
                          <p className="mt-1 text-sm text-gray-600">
                            Note: {call.manager_notes}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={call.status === "reviewed" ? "default" : "secondary"}>
                        {call.status}
                      </Badge>
                      {call.score !== null ? (
                        <span
                          className={`rounded-full px-3 py-1 text-sm font-bold ${
                            call.score >= 7
                              ? "bg-green-100 text-green-700"
                              : call.score >= 4
                              ? "bg-yellow-100 text-yellow-700"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {call.score}/10
                        </span>
                      ) : (
                        <span className="text-sm text-gray-400">—</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
