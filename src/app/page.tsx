"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import KnowledgeCompanion from "@/components/knowledge-companion";
import type { ConversationTurn, Definition, LearnResponse, Source } from "@/lib/learn";

interface Message extends ConversationTurn {
  id: number;
}

const starters = [
  "How do Neural Networks learn?",
  "What is Quantum Entanglement?",
  "How does CRISPR work?",
];

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sources, setSources] = useState<Source[]>([]);
  const [definitions, setDefinitions] = useState<Definition[]>([]);
  const [summary, setSummary] = useState<string[]>([]);
  const messageEnd = useRef<HTMLDivElement>(null);
  const messageSequence = useRef(0);

  useEffect(() => {
    messageEnd.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  async function submitPrompt(value: string) {
    const question = value.trim();
    if (!question || loading) return;

    const userMessage: Message = {
      id: ++messageSequence.current,
      role: "user",
      content: question,
    };
    const previousTurns = messages.map(({ role, content }) => ({ role, content }));
    setMessages((current) => [...current, userMessage]);
    setPrompt("");
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/learn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: question, history: previousTurns.slice(-8) }),
      });
      const result = (await response.json()) as LearnResponse & { error?: string };
      if (!response.ok) throw new Error(result.error || "Something went wrong. Please try again.");

      setMessages((current) => [
        ...current,
        {
          id: ++messageSequence.current,
          role: "tutor",
          content: result.socraticReply,
        },
      ]);
      setSources((current) =>
        [...result.sources, ...current]
          .filter(
            (source, index, list) =>
              list.findIndex((item) => item.url === source.url) === index,
          )
          .slice(0, 8),
      );
      setDefinitions((current) =>
        [...result.definitions, ...current]
          .filter(
            (definition, index, list) =>
              list.findIndex(
                (item) => item.term.toLowerCase() === definition.term.toLowerCase(),
              ) === index,
          )
          .slice(0, 12),
      );
      setSummary((current) =>
        [...result.summaryBullets, ...current]
          .filter((item, index, list) => list.indexOf(item) === index)
          .slice(0, 6),
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitPrompt(prompt);
  }

  function resetTopic() {
    setMessages([]);
    setPrompt("");
    setError("");
    setSources([]);
    setDefinitions([]);
    setSummary([]);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="Socratic Learning home">
          <span className="brand-mark" aria-hidden="true">S</span>
          <span>Socratic <span className="brand-light">Learning</span></span>
        </Link>
        <div className="topbar-actions">
          <span className="challenge-badge"><span aria-hidden="true">✦</span> CHALLENGE 03</span>
          <button className="reset-button" type="button" onClick={resetTopic} aria-label="Start a new topic and clear the conversation">
            <span aria-hidden="true">↻</span> New topic
          </button>
        </div>
      </header>

      <main className="workspace">
        <section className="arena" aria-label="Socratic chat arena">
          <div className="arena-heading">
            <div>
              <p className="eyebrow">YOUR LEARNING SPACE</p>
              <h1>Curiosity, <span>meet clarity.</span></h1>
              <p className="arena-subtitle">Explore one idea at a time. Your tutor will guide, not lecture.</p>
            </div>
            <div className="online-indicator"><span /> LIVE TUTOR</div>
          </div>

          <div className="chat-panel">
            {messages.length === 0 ? (
              <div className="empty-state">
                <div className="sparkle" aria-hidden="true">✳</div>
                <p className="eyebrow">A BETTER WAY TO LEARN</p>
                <h2>Start with a question.</h2>
                <p className="empty-copy">Pick a spark below or bring your own curiosity. We’ll find the thread together.</p>
                <div className="starter-list" aria-label="Starter concepts">
                  {starters.map((starter, index) => (
                    <button
                      className="starter-chip"
                      key={starter}
                      type="button"
                      aria-label={`Explore starter concept: ${starter}`}
                      onClick={() => void submitPrompt(starter)}
                    >
                      <span className="chip-number">0{index + 1}</span>{starter}<span aria-hidden="true">↗</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="message-list" aria-live="polite" aria-relevant="additions text">
                {messages.map((message) => (
                  <article className={`message message-${message.role}`} key={message.id}>
                    {message.role === "tutor" && (
                      <span className="tutor-avatar" aria-hidden="true">S</span>
                    )}
                    <div className="message-content">
                      <p className="message-label">{message.role === "user" ? "YOU" : "SOCRATIC TUTOR"}</p>
                      <p className="message-text">{message.content}</p>
                    </div>
                    {message.role === "user" && <span className="user-avatar" aria-hidden="true">Y</span>}
                  </article>
                ))}
                {loading && (
                  <div className="thinking-state" role="status" aria-label="Searching sources and preparing your next question">
                    <span className="tutor-avatar" aria-hidden="true">S</span>
                    <span className="loader" aria-hidden="true" />
                    <span>Finding a thoughtful next step…</span>
                  </div>
                )}
                <div ref={messageEnd} />
              </div>
            )}
          </div>

          {error && <p className="error-message" role="alert">{error}</p>}
          <form className="composer" onSubmit={handleSubmit}>
            <label className="sr-only" htmlFor="question-input">Ask Socratic Learning a question or share an answer</label>
            <textarea
              id="question-input"
              aria-label="Ask Socratic Learning a question or share an answer"
              maxLength={1000}
              placeholder="Ask a question or share what you think…"
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void submitPrompt(prompt);
                }
              }}
              rows={1}
              disabled={loading}
            />
            <span className="character-count" aria-hidden="true">{prompt.length}/1000</span>
            <button className="send-button" type="submit" disabled={loading || !prompt.trim()} aria-label="Send your question">
              {loading ? <span className="button-spinner" aria-hidden="true" /> : <span aria-hidden="true">↑</span>}
            </button>
          </form>
          <p className="composer-note">Grounded in live search. Built to make you think.</p>
        </section>

        <KnowledgeCompanion
          sources={sources}
          definitions={definitions}
          summary={summary}
        />
      </main>
      <footer className="page-footer"><span>Socratic Learning</span><span>Learn by thinking, not scrolling.</span></footer>
    </div>
  );
}
