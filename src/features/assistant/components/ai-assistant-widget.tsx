"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Fab,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import {
  ArrowForwardRounded,
  ChatRounded,
  CloseRounded,
  SendRounded,
  SettingsRounded,
  SmartToyRounded,
  HelpOutlineRounded,
} from "@mui/icons-material";
import { SYSTEM_FAQ, type FAQItem } from "../faq/system-faq";
import { findFAQItem } from "../faq/faq-matcher";
import {
  askAssistantAction,
  getAssistantProviderStatusAction,
  type AssistantProviderStatus,
} from "../actions/assistant-actions";
import { trackAssistantQuestionAction } from "../actions/assistant-tracking-actions";
import { useLocale } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { componentTokens, designGradients, zIndexTokens } from "@/shared/theme/tokens";

type Message = {
  id: string;
  sender: "user" | "bot";
  text: string;
  timestamp: Date;
  action?: {
    href: string;
    label: string;
  };
};

type AssistantAction = {
  href: string;
  label: string;
};

type AIAssistantWidgetProps = {
  isAdmin: boolean;
};

export function AIAssistantWidget({ isAdmin }: AIAssistantWidgetProps) {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const isAr = locale === "ar";
  
  // Drawer/Chat Window visibility
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      sender: "bot",
      text: isAr
        ? "مرحباً بك! أنا مساعدك الذكي للصيدلية. كيف يمكنني مساعدتك اليوم؟ يمكنك اختيار سؤال سريع من الأسفل أو سؤالي مباشرة."
        : "Hello! I am your Pharmacy CRM AI Guide. How can I help you today? You can select a quick FAQ below or ask me anything directly.",
      timestamp: new Date(),
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Provider status is read-only and never contains a secret.
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [providerStatus, setProviderStatus] = useState<AssistantProviderStatus | null>(null);
  const [providerStatusLoading, setProviderStatusLoading] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (!isAdmin || !settingsOpen) return;

    let cancelled = false;
    setProviderStatusLoading(true);
    void getAssistantProviderStatusAction()
      .then((result) => {
        if (cancelled || !result.success) return;
        setProviderStatus({
          configured: result.configured,
          provider: result.provider,
          localAvailable: result.localAvailable,
        });
      })
      .finally(() => {
        if (!cancelled) setProviderStatusLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isAdmin, settingsOpen]);

  // Scroll to bottom helper
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  useEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true;
      window.requestAnimationFrame(() => inputRef.current?.focus());
      return;
    }

    if (wasOpenRef.current) {
      triggerRef.current?.focus({ preventScroll: true });
    }
  }, [isOpen]);

  useEffect(() => {
    const handleGuidedRequest = (event: Event) => {
      const detail = (event as CustomEvent<{ prompt?: string; href?: string; label?: string }>).detail;
      const prompt = detail?.prompt;
      const href = detail?.href;
      if (!prompt || !href || !href.startsWith("/")) return;

      setIsOpen(true);
      setMessages((prev) => [
        ...prev,
        {
          id: `guide-${Date.now()}`,
          sender: "bot",
          text: prompt,
          timestamp: new Date(),
          action: {
            href,
            label: detail.label ?? (isAr ? "فتح الشاشة المناسبة" : "Open the right screen"),
          },
        },
      ]);
    };

    window.addEventListener("zainx:open-assistant", handleGuidedRequest);
    return () => window.removeEventListener("zainx:open-assistant", handleGuidedRequest);
  }, [isAr]);

  // Handle FAQ Quick Button Click (Zero latency answer)
  const handleFAQClick = (item: FAQItem) => {
    void trackAssistantQuestionAction({
      text: isAr ? item.questionAr : item.question,
      locale: isAr ? "ar" : "en",
      pagePath: pathname,
      source: "LOCAL",
    });

    const userQ: Message = {
      id: `q-${Date.now()}`,
      sender: "user",
      text: isAr ? item.questionAr : item.question,
      timestamp: new Date(),
    };

    const botA: Message = {
      id: `a-${Date.now()}`,
      sender: "bot",
      text: isAr ? item.answerAr : item.answer,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userQ, botA]);
  };

  // All CRM retrieval and optional provider calls stay on the server.
  const callAI = async (prompt: string, history: Message[]) => {
    const formattedHistory = history.map((m) => ({ sender: m.sender, text: m.text }));
    const serverResult = await askAssistantAction(prompt, formattedHistory, {
      locale: isAr ? "ar" : "en",
      pagePath: pathname,
    });

    if (serverResult.success && serverResult.text) return serverResult.text;
    return serverResult.error ||
      (isAr ? "تعذر إكمال طلب المساعد." : "The assistant could not complete that request.");
  };

  const extractAction = (text: string): { text: string; action?: AssistantAction } => {
    const match = text.match(/\[\[ZAINX_ACTION\s+href="(\/[^"]*)"\s+label="([^"]+)"\]\]/);
    if (!match) return { text };

    const href = match[1];
    if (!href.startsWith("/")) return { text: text.replace(match[0], "").trim() };

    return {
      text: text.replace(match[0], "").trim(),
      action: { href, label: match[2] },
    };
  };

  // Handle Send Message
  const handleSend = async () => {
    const text = inputText.trim();
    if (!text) return;

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      sender: "user",
      text,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText("");

    // Use verified FAQ content before spending an API request.
    const matchedFAQ = findFAQItem(text, isAr ? "ar" : "en");
    const offlineAnswer = matchedFAQ ? (isAr ? matchedFAQ.answerAr : matchedFAQ.answer) : null;
    if (offlineAnswer) {
      setIsLoading(true);
      setTimeout(() => {
        const botMsg: Message = {
          id: `bot-${Date.now()}`,
          sender: "bot",
          text: offlineAnswer,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, botMsg]);
        setIsLoading(false);
      }, 400);
      return;
    }

    setIsLoading(true);

    const botResponseText = await callAI(text, messages);
    const parsedResponse = extractAction(botResponseText);
    
    const botMsg: Message = {
      id: `bot-${Date.now()}`,
      sender: "bot",
      text: parsedResponse.text,
      timestamp: new Date(),
      action: parsedResponse.action,
    };

    setMessages((prev) => [...prev, botMsg]);
    setIsLoading(false);
  };

  return (
    <>
      {/* 1. Floating Action Button (FAB) */}
      <Fab
        ref={triggerRef}
        color="primary"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={
          isOpen
            ? isAr
              ? "إغلاق المساعد الذكي"
              : "Close AI assistant"
            : isAr
              ? "فتح المساعد الذكي"
              : "Open AI assistant"
        }
        aria-expanded={isOpen ? "true" : "false"}
        aria-controls={isOpen ? "ai-assistant-panel" : undefined}
        data-testid="ai-assistant-trigger"
        sx={{
          position: "fixed",
          bottom: { xs: 16, sm: 24 },
          insetInlineEnd: { xs: 16, sm: 24 },
          zIndex: zIndexTokens.assistant,
          backgroundImage: designGradients.heroPrimary,
          boxShadow: "var(--ds-elevation-hero)",
          transition: "transform 200ms ease, box-shadow 200ms ease",
          "&:hover": {
            transform: "scale(1.05) rotate(5deg)",
          },
        }}
      >
        {isOpen ? <CloseRounded /> : <ChatRounded />}
      </Fab>

      {/* 2. Interactive Responsive Chat Window */}
      {isOpen && (
        <Paper
          id="ai-assistant-panel"
          role="dialog"
          aria-modal={false}
          aria-labelledby="ai-assistant-title"
          onKeyDown={(event) => {
            if (event.key === "Escape") setIsOpen(false);
          }}
          sx={{
            position: "fixed",
            bottom: { xs: 80, sm: 96 },
            insetInlineEnd: { xs: 16, sm: 24 },
            width: { xs: "calc(100vw - 32px)", sm: 380, md: 420 },
            height: { xs: "calc(80dvh - 90px)", sm: 540, md: 600 },
            maxHeight: 700,
            zIndex: zIndexTokens.assistant,
            borderRadius: componentTokens.hero.radius,
            overflow: "hidden",
            boxShadow: "var(--ds-elevation-overlay)",
            border: "1px solid",
            borderColor: "divider",
            display: "flex",
            flexDirection: "column",
            bgcolor: "background.paper",
            backgroundImage: "none",
            animation: "fadeInUp 200ms cubic-bezier(0.16, 1, 0.3, 1) forwards",
            "@keyframes fadeInUp": {
              from: { opacity: 0, transform: "translateY(20px)" },
              to: { opacity: 1, transform: "translateY(0)" },
            },
          }}
        >
          {/* Header Banner */}
          <Box
            sx={{
              p: 2,
              bgcolor: "action.hover",
              backgroundImage: "none",
              borderBottom: 1,
              borderColor: "divider",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
              <Avatar sx={{ bgcolor: "primary.dark", color: "primary.contrastText", width: 38, height: 38 }}>
                <SmartToyRounded />
              </Avatar>
              <Box>
                <Typography id="ai-assistant-title" variant="subtitle2" sx={{ fontWeight: 850 }}>
                  {isAr ? "المساعد الذكي للصيدلية" : "Pharmacy AI Guide"}
                </Typography>
                <Typography variant="caption" color="success.main" sx={{ fontWeight: 800 }}>
                  ● {isAr ? "متصل ومستعد" : "Online & ready"}
                </Typography>
              </Box>
            </Stack>

            <Stack direction="row" spacing={0.5}>
              {isAdmin && (
                <IconButton
                  size="small"
                  onClick={() => setSettingsOpen(true)}
                  title="AI Settings"
                  aria-label="AI Settings"
                >
                  <SettingsRounded fontSize="small" />
                </IconButton>
              )}
              <IconButton
                size="small"
                onClick={() => setIsOpen(false)}
                aria-label="Close AI assistant"
              >
                <CloseRounded fontSize="small" />
              </IconButton>
            </Stack>
          </Box>

          {/* Messages List Area */}
          <Box
            role="log"
            aria-live="polite"
            aria-atomic="false"
            aria-busy={isLoading}
            aria-label={isAr ? "رسائل المساعد" : "Assistant messages"}
            sx={{
              flex: 1,
              overflowY: "auto",
              p: 2,
              display: "flex",
              flexDirection: "column",
              gap: 2,
              bgcolor: "background.default",
              backgroundImage: "none",
            }}
          >
            {messages.map((msg) => (
              <Box
                key={msg.id}
                sx={{
                  alignSelf: msg.sender === "user" ? "flex-end" : "flex-start",
                  maxWidth: "85%",
                }}
              >
                <Card
                  variant="elevation"
                  sx={{
                    borderRadius:
                      msg.sender === "user" ? "14px 14px 2px 14px" : "14px 14px 14px 2px",
                    backgroundColor: msg.sender === "user" ? "primary.dark" : "background.paper",
                    backgroundImage: "none",
                    color: msg.sender === "user" ? "primary.contrastText" : "text.primary",
                    border: "1px solid",
                    borderColor: msg.sender === "user" ? "primary.dark" : "divider",
                    boxShadow:
                      msg.sender === "user" ? "0 6px 16px rgba(37, 99, 235, 0.18)" : "none",
                    "& .MuiCardContent-root": {
                      color: "inherit",
                    },
                  }}
                >
                  <CardContent sx={{ p: 1.5, "&:last-child": { pb: 1.5 } }}>
                    <Typography
                      variant="body2"
                      sx={{ whiteSpace: "pre-line", lineHeight: 1.45, color: "inherit" }}
                    >
                      {msg.text}
                    </Typography>
                    {msg.action ? (
                      <Button
                        type="button"
                        variant={msg.sender === "user" ? "outlined" : "contained"}
                        size="small"
                        onClick={() => router.push(msg.action!.href)}
                        endIcon={<ArrowForwardRounded sx={{ transform: isAr ? "scaleX(-1)" : undefined }} />}
                        sx={{
                          mt: 1.25,
                          minHeight: 40,
                          fontWeight: 800,
                          color: msg.sender === "user" ? "inherit" : "primary.contrastText",
                          bgcolor: msg.sender === "user" ? "transparent" : "primary.main",
                        }}
                      >
                        {msg.action.label}
                      </Button>
                    ) : null}
                  </CardContent>
                </Card>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{
                    display: "block",
                    mt: 0.5,
                    textAlign: msg.sender === "user" ? "right" : "left",
                    fontSize: "0.68rem",
                  }}
                >
                  {msg.timestamp.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })}
                </Typography>
              </Box>
            ))}

            {isLoading && (
              <Box sx={{ alignSelf: "flex-start", display: "flex", alignItems: "center", gap: 1 }}>
                <CircularProgress size={16} />
                <Typography variant="caption" color="text.secondary">
                  {isAr ? "يفكر..." : "Thinking..."}
                </Typography>
              </Box>
            )}
            <div ref={messagesEndRef} />
          </Box>

          {/* Quick FAQ Suggestion Chips */}
          <Box
            sx={{
              p: 1.5,
              borderTop: 1,
              borderColor: "divider",
              bgcolor: "background.paper",
              backgroundImage: "none",
              overflowX: "auto",
              whiteSpace: "nowrap",
              display: "flex",
              gap: 1,
              "&::-webkit-scrollbar": { display: "none" }, // hide scrollbar
            }}
          >
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <HelpOutlineRounded fontSize="small" sx={{ color: "text.secondary" }} />
              {SYSTEM_FAQ.map((item) => (
                <Chip
                  key={item.question}
                  label={isAr ? item.questionAr : item.question}
                  size="small"
                  onClick={() => handleFAQClick(item)}
                  sx={{
                    cursor: "pointer",
                    fontWeight: 700,
                    color: "text.primary",
                    bgcolor: "background.paper",
                    borderColor: "divider",
                    "&:hover": {
                      bgcolor: "action.hover",
                      borderColor: "primary.main",
                    },
                    "&:focus-visible": {
                      outline: "2px solid",
                      outlineColor: "primary.main",
                      outlineOffset: 2,
                    },
                  }}
                  variant="outlined"
                />
              ))}
            </Stack>
          </Box>

          {/* Input text send area */}
          <Box
            sx={{
              p: 1.5,
              borderTop: 1,
              borderColor: "divider",
              bgcolor: "background.paper",
              backgroundImage: "none",
            }}
          >
            <Stack direction="row" spacing={1}>
              <TextField
                inputRef={inputRef}
                fullWidth
                size="small"
                placeholder={isAr ? "اكتب سؤالك هنا..." : "Ask your question here..."}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSend();
                }}
                slotProps={{
                  htmlInput: {
                    "aria-label": isAr ? "اكتب سؤالك هنا" : "Ask your question here",
                  },
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          size="small"
                          onClick={handleSend}
                          disabled={isLoading}
                          aria-label="Send message"
                          sx={{
                            color: "primary.contrastText",
                            bgcolor: "primary.dark",
                            "&:hover": { bgcolor: "primary.main" },
                            "&.Mui-disabled": {
                              color: "text.disabled",
                              bgcolor: "action.disabledBackground",
                            },
                          }}
                        >
                          <SendRounded fontSize="small" />
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
              />
            </Stack>
          </Box>
        </Paper>
      )}

      {/* 3. Safe server-side provider status dialog */}
      <Dialog
        open={isAdmin && settingsOpen}
        onClose={() => setSettingsOpen(false)}
        aria-labelledby="ai-settings-title"
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle id="ai-settings-title" sx={{ fontWeight: 850 }}>
          {isAr ? "إعدادات مساعد الذكاء الاصطناعي" : "AI Assistant Settings"}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ py: 1 }}>
            <Typography variant="body2" color="text.secondary">
              {isAr
                ? "يعمل المساعد أولاً ببيانات CRM المحلية والأسئلة المعتمدة. يتم إعداد مزود الذكاء الاصطناعي الاختياري على الخادم فقط."
                : "The assistant uses local CRM knowledge and reviewed FAQs first. Optional external AI is configured on the server only."}
            </Typography>

            <Stack spacing={1.25} role="status" aria-live="polite">
              <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                {isAr ? "حالة إعداد الخادم" : "Server configuration status"}
              </Typography>
              {providerStatusLoading ? (
                <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                  <CircularProgress size={18} aria-label={isAr ? "جار التحقق" : "Checking status"} />
                  <Typography variant="body2" color="text.secondary">
                    {isAr ? "جار التحقق من الحالة..." : "Checking configuration..."}
                  </Typography>
                </Stack>
              ) : (
                <Stack spacing={0.75}>
                  <Typography variant="body2">
                    {isAr ? "المعرفة المحلية: " : "Local CRM knowledge: "}
                    <strong>{providerStatus?.localAvailable ? (isAr ? "متاحة" : "available") : (isAr ? "غير متاحة" : "unavailable")}</strong>
                  </Typography>
                  <Typography variant="body2">
                    {isAr ? "المزود الخارجي: " : "External provider: "}
                    <strong>
                      {providerStatus?.configured
                        ? providerStatus.provider === "openai"
                          ? "OpenAI"
                          : "Gemini"
                        : isAr
                          ? "غير مهيأ"
                          : "not configured"}
                    </strong>
                  </Typography>
                </Stack>
              )}
              <Typography variant="caption" color="text.secondary">
                {isAr
                  ? "لا يتم عرض أو إرسال مفاتيح الخدمة إلى المتصفح."
                  : "Provider keys are never displayed or sent to the browser."}
              </Typography>
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSettingsOpen(false)} color="inherit">
            {isAr ? "إلغاء" : "Cancel"}
          </Button>
          <Button onClick={() => setSettingsOpen(false)} variant="contained">
            {isAr ? "تم" : "Done"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
