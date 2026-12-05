"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { EchoComment, Memory } from "@/types/memory";
import { useSocial } from "@/components/providers/SocialProvider";
import { useAppState } from "@/components/providers/AppStateProvider";
import { COMMENT_MAX } from "@/lib/social";
import { Menu } from "@/components/ui/Menu";
import { Orb, timeAgo } from "@/components/memory/bits";

export function useComments(echoId: string) {
  const { subscribeComments } = useSocial();
  const [comments, setComments] = useState<EchoComment[] | null>(null);
  useEffect(() => subscribeComments(echoId, setComments), [echoId, subscribeComments]);
  return comments;
}

/** Anonymous comment list. The echo's author is marked "Author"; your own say "You". */
export function CommentList({ memory, comments }: { memory: Memory; comments: EchoComment[] | null }) {
  const { deleteComment } = useSocial();
  const { showToast } = useAppState();
  const [hidden, setHidden] = useState<string[]>([]);

  if (comments === null) {
    return <p className="py-6 text-center text-[13px] text-muted" role="status">Loading comments…</p>;
  }
  const visible = comments.filter((c) => !hidden.includes(c.id));
  if (!visible.length) {
    return (
      <div className="py-8 text-center">
        <p className="text-[16px] font-semibold">No comments yet.</p>
        <p className="mt-1 text-[13.5px] text-muted">Say something kind to whoever left this.</p>
      </div>
    );
  }
  return (
    <ul className="space-y-4">
      {visible.map((c) => {
        const isAuthor = (memory.authorId && c.authorId === memory.authorId) || (!memory.authorId && memory.isLocallyCreated && c.isMine);
        return (
          <li key={c.id} className="flex gap-3">
            <Orb size={30} />
            <div className="min-w-0 flex-1">
              <p className="text-[14px] leading-snug">
                <span className="font-semibold">{c.isMine ? "You" : "Someone"}</span>
                {isAuthor && (
                  <span className="ml-1.5 rounded-full bg-surface-2 px-1.5 py-[1px] text-[11px] font-semibold text-accent-text">Author</span>
                )}{" "}
                <span className="whitespace-pre-line break-words">{c.text}</span>
              </p>
              <p className="mt-0.5 text-[12px] text-muted">{timeAgo(c.createdAt)}</p>
            </div>
            <Menu
              size={16}
              label="Comment options"
              items={
                c.isMine
                  ? [
                      {
                        label: "Delete comment",
                        danger: true,
                        onSelect: () => deleteComment(memory.id, c.id).then(() => showToast("Comment deleted.")),
                      },
                    ]
                  : [
                      {
                        label: "Hide comment",
                        onSelect: () => {
                          setHidden((h) => [...h, c.id]);
                          showToast("Hidden for you.");
                        },
                      },
                    ]
              }
            />
          </li>
        );
      })}
    </ul>
  );
}

export function CommentComposer({ echoId, inputRef }: { echoId: string; inputRef?: React.RefObject<HTMLInputElement | null> }) {
  const { addComment } = useSocial();
  const { showToast } = useAppState();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const id = useId();
  const local = useRef<HTMLInputElement>(null);
  const ref = inputRef ?? local;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setBusy(true);
    const ok = await addComment(echoId, t);
    setBusy(false);
    if (ok) setText("");
    else showToast("Your comment is still here. Try again when you're ready.");
  }

  return (
    <form onSubmit={submit} className="flex items-center gap-3">
      <label htmlFor={id} className="sr-only">
        Add a comment
      </label>
      <input
        id={id}
        ref={ref}
        value={text}
        maxLength={COMMENT_MAX}
        onChange={(e) => setText(e.target.value)}
        placeholder="Add a comment…"
        className="min-h-11 min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-muted"
      />
      <button type="submit" disabled={!text.trim() || busy} className="text-[14px] font-semibold text-accent-text disabled:opacity-40">
        Post
      </button>
    </form>
  );
}
