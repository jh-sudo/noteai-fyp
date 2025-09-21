
import { useEffect, useState } from "react";
import APIService from "@/services/api.js";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card.jsx";
import { Button } from "@/components/ui/button.jsx";
import { FileText, RefreshCw } from "lucide-react";

export default function HistoryView({ onSelect }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    try {
      setLoading(true);
      setError("");
      const data = await APIService.getUploadedFiles();
      setItems(Array.isArray(data) ? data : (data.items || []));
    } catch (e) {
      setError(e.message || "Failed to load history");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  return (
    <div className="container mx-auto px-4 py-10">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold">Previously Uploaded Summaries</h2>
          <p className="text-gray-600">Pick one to open its summary, quiz, or flashcards</p>
        </div>
        <Button onClick={load} variant="outline" className="gap-2">
          <RefreshCw className="h-4 w-4" /> Refresh
        </Button>
      </div>

      {loading && <p className="text-gray-600">Loading...</p>}
      {error && <p className="text-red-600">{error}</p>}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {items.map((it, idx) => (
          <Card key={idx} className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-center gap-3">
                <FileText className="h-6 w-6 text-blue-600" />
                <div>
                  <CardTitle className="text-base break-all">{it.original_filename || it.filename || "Uploaded file"}</CardTitle>
                  <CardDescription className="text-sm">
                    ID: {it.id || it.file_id || it.documentId}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => onSelect?.(it, "summary")}>Open</Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
