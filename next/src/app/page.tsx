"use client";

import { useState, useTransition } from "react";
import { generateContentAction } from "../../app/actions/generate";

export default function Page() {
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState<string>("");
  const [isPending, startTransition] = useTransition();

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const text = await generateContentAction({ prompt });
      setResult(text);
    });
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8 gap-6">
      <h1 className="text-3xl font-bold">Server Actions 生成内容</h1>
      <form onSubmit={onSubmit} className="w-full max-w-2xl flex flex-col gap-4">
        <textarea
          className="w-full rounded border p-3"
          rows={6}
          placeholder="输入提示词，如：为新产品发布撰写一段社交媒体文案"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
        />
        <button
          type="submit"
          className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-60"
          disabled={isPending || !prompt}
        >
          {isPending ? "生成中..." : "生成内容"}
        </button>
      </form>
      {result && (
        <section className="w-full max-w-2xl rounded border p-4 bg-gray-50">
          <h2 className="text-xl font-semibold mb-2">生成结果</h2>
          <pre className="whitespace-pre-wrap">{result}</pre>
        </section>
      )}
    </main>
  );
}