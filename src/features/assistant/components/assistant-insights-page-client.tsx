"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useLocale, useMessages } from "next-intl";
import { useRouter } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import {
  ArticleRounded,
  CheckCircleRounded,
  PsychologyAltRounded,
  QuestionAnswerRounded,
  SearchRounded,
  ThumbDownAltRounded,
  ThumbUpAltRounded,
  WarningAmberRounded,
} from "@mui/icons-material";
import type { AssistantInsightsData } from "../queries/get-assistant-insights";
import {
  approveAssistantQuestionAction,
  updateAssistantQuestionStatusAction,
} from "../actions/assistant-insights-actions";
import { showError, showSuccess } from "@/shared/lib/toast";

type QuestionRow = AssistantInsightsData["questions"][number];
type QuestionStatus = "NEW" | "REVIEWING" | "APPROVED" | "IGNORED";
type QuestionSource = "LOCAL" | "INTERNAL" | "EXTERNAL" | "UNANSWERED";

type AnswerForm = {
  questionAr: string;
  questionEn: string;
  answerAr: string;
  answerEn: string;
  category: string;
  keywordsAr: string;
  keywordsEn: string;
  actionHref: string;
  guideImagePath: string;
};

const emptyForm: AnswerForm = {
  questionAr: "",
  questionEn: "",
  answerAr: "",
  answerEn: "",
  category: "general",
  keywordsAr: "",
  keywordsEn: "",
  actionHref: "",
  guideImagePath: "",
};

function articleKeywords(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function questionForm(row: QuestionRow): AnswerForm {
  const article = row.knowledgeArticle;
  return {
    questionAr: article?.questionAr ?? (row.language === "AR" ? row.sampleText : ""),
    questionEn: article?.questionEn ?? (row.language === "EN" ? row.sampleText : ""),
    answerAr: article?.answerAr ?? "",
    answerEn: article?.answerEn ?? "",
    category: article?.category ?? "general",
    keywordsAr: articleKeywords(article?.keywordsAr).join(", "),
    keywordsEn: articleKeywords(article?.keywordsEn).join(", "),
    actionHref: article?.actionHref ?? "",
    guideImagePath: article?.guideImagePath ?? "",
  };
}

export function AssistantInsightsPageClient({
  data,
}: {
  data: AssistantInsightsData;
}) {
  const messages = useMessages() as Record<string, any>;
  const text = (messages.assistantInsights ?? {}) as Record<string, string>;
  const locale = useLocale();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [source, setSource] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [answerOpen, setAnswerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<AnswerForm>(emptyForm);

  const rows = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();
    return data.questions.filter((row) => {
      const matchesSearch = !normalizedSearch ||
        [row.sampleText, row.pagePath ?? "", ...row.variants.map((variant) => variant.text)]
          .join(" ")
          .toLocaleLowerCase()
          .includes(normalizedSearch);
      return (
        matchesSearch &&
        (!status || row.status === status) &&
        (!source || row.source === source)
      );
    });
  }, [data.questions, search, source, status]);

  const selected = data.questions.find((row) => row.id === selectedId) ?? null;
  const labels = {
    status: (value: QuestionStatus) => text[`status${value[0]}${value.slice(1).toLocaleLowerCase()}`] ?? value,
    source: (value: QuestionSource) => text[`source${value[0]}${value.slice(1).toLocaleLowerCase()}`] ?? value,
  };

  const formatDate = (value: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(
      new Date(value),
    );

  const handleStatus = async (nextStatus: QuestionStatus) => {
    if (!selected) return;
    try {
      await updateAssistantQuestionStatusAction(selected.id, nextStatus);
      showSuccess(text.statusUpdated);
      router.refresh();
    } catch {
      showError(text.saveError);
    }
  };

  const openAnswer = () => {
    if (!selected) return;
    setForm(questionForm(selected));
    setAnswerOpen(true);
  };

  const updateForm = (key: keyof AnswerForm, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const handleApprove = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await approveAssistantQuestionAction({
        questionId: selected.id,
        questionAr: form.questionAr,
        questionEn: form.questionEn,
        answerAr: form.answerAr,
        answerEn: form.answerEn,
        category: form.category,
        keywordsAr: form.keywordsAr.split(",").map((value) => value.trim()).filter(Boolean),
        keywordsEn: form.keywordsEn.split(",").map((value) => value.trim()).filter(Boolean),
        actionHref: form.actionHref,
        guideImagePath: form.guideImagePath,
      });
      setAnswerOpen(false);
      showSuccess(text.saved);
      router.refresh();
    } catch {
      showError(text.saveError);
    } finally {
      setSaving(false);
    }
  };

  const metrics = [
    { label: text.totalQuestions, value: data.metrics.totalQuestions, icon: QuestionAnswerRounded, color: "primary.main" },
    { label: text.newQuestions, value: data.metrics.newQuestions, icon: PsychologyAltRounded, color: "info.main" },
    { label: text.unansweredQuestions, value: data.metrics.unansweredQuestions, icon: WarningAmberRounded, color: "warning.main" },
    { label: text.approvedArticles, value: data.metrics.approvedArticles, icon: ArticleRounded, color: "success.main" },
  ];

  return (
    <Stack spacing={2}>
      <Alert severity="info" icon={<PsychologyAltRounded />}>
        {text.privacyNotice}
      </Alert>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, minmax(0, 1fr))" },
          gap: 1.5,
        }}
      >
        {metrics.map(({ label, value, icon: Icon, color }) => (
          <Card key={label} variant="outlined">
            <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
              <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                <Box sx={{ display: "grid", placeItems: "center", width: 36, height: 36, borderRadius: 2, bgcolor: "action.hover", color }}>
                  <Icon fontSize="small" />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="caption" color="text.secondary" noWrap>{label}</Typography>
                  <Typography component="h2" variant="h5" sx={{ fontWeight: 850 }}>{value}</Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Box>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1fr) 340px" }, gap: 2, alignItems: "start" }}>
        <Card variant="outlined">
          <CardContent sx={{ p: { xs: 1.5, md: 2 }, "&:last-child": { pb: 2 } }}>
            <Stack spacing={1.5}>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                <TextField
                  fullWidth
                  size="small"
                  aria-label={text.searchPlaceholder || "Search questions"}
                  placeholder={text.searchPlaceholder}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  slotProps={{
                    htmlInput: {
                      "aria-label": text.searchPlaceholder || "Search questions",
                    },
                    input: { startAdornment: <SearchRounded color="action" sx={{ mr: 1 }} /> },
                  }}
                />
                <Select aria-label={text.allStatuses} size="small" value={status} displayEmpty onChange={(event) => setStatus(event.target.value)} sx={{ minWidth: 160 }}>
                  <MenuItem value="">{text.allStatuses}</MenuItem>
                  <MenuItem value="NEW">{text.statusNew}</MenuItem>
                  <MenuItem value="REVIEWING">{text.statusReviewing}</MenuItem>
                  <MenuItem value="APPROVED">{text.statusApproved}</MenuItem>
                  <MenuItem value="IGNORED">{text.statusIgnored}</MenuItem>
                </Select>
                <Select aria-label={text.allSources} size="small" value={source} displayEmpty onChange={(event) => setSource(event.target.value)} sx={{ minWidth: 160 }}>
                  <MenuItem value="">{text.allSources}</MenuItem>
                  <MenuItem value="LOCAL">{text.sourceLocal}</MenuItem>
                  <MenuItem value="INTERNAL">{text.sourceInternal}</MenuItem>
                  <MenuItem value="EXTERNAL">{text.sourceExternal}</MenuItem>
                  <MenuItem value="UNANSWERED">{text.sourceUnanswered}</MenuItem>
                </Select>
              </Stack>

              <TableContainer component={Paper} variant="outlined" tabIndex={0}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>{text.question}</TableCell>
                      <TableCell>{text.occurrences}</TableCell>
                      <TableCell>{text.language}</TableCell>
                      <TableCell>{text.source}</TableCell>
                      <TableCell>{text.status}</TableCell>
                      <TableCell>{text.lastSeen}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {rows.map((row) => (
                      <TableRow
                        key={row.id}
                        hover
                        selected={selectedId === row.id}
                        onClick={() => setSelectedId(row.id)}
                        sx={{ cursor: "pointer" }}
                      >
                        <TableCell sx={{ maxWidth: 300 }}>
                          <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>{row.sampleText}</Typography>
                          <Typography variant="caption" color="text.secondary" noWrap>{row.pagePath || "-"}</Typography>
                        </TableCell>
                        <TableCell>{row.occurrenceCount}</TableCell>
                        <TableCell><Chip size="small" label={row.language === "AR" ? "AR" : "EN"} /></TableCell>
                        <TableCell><Chip size="small" variant="outlined" label={labels.source(row.source)} /></TableCell>
                        <TableCell><Chip size="small" color={row.status === "APPROVED" ? "success" : row.status === "NEW" ? "warning" : "default"} label={labels.status(row.status)} /></TableCell>
                        <TableCell sx={{ whiteSpace: "nowrap" }}>{formatDate(row.lastSeenAt)}</TableCell>
                      </TableRow>
                    ))}
                    {!rows.length ? (
                      <TableRow><TableCell colSpan={6}><Typography align="center" color="text.secondary" sx={{ py: 4 }}>{text.noQuestions}</Typography></TableCell></TableRow>
                    ) : null}
                  </TableBody>
                </Table>
              </TableContainer>
            </Stack>
          </CardContent>
        </Card>

        <Card variant="outlined" sx={{ position: { md: "sticky" }, top: { md: 84 } }}>
          <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
            {selected ? (
              <Stack spacing={1.75}>
                <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-start", gap: 1 }}>
                  <Box>
                    <Typography variant="overline" color="text.secondary">{text.questionDetails}</Typography>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>{selected.sampleText}</Typography>
                  </Box>
                  <Chip size="small" label={labels.status(selected.status)} color={selected.status === "APPROVED" ? "success" : "default"} />
                </Stack>
                <Divider />
                <Stack spacing={0.5}>
                  <Typography variant="caption" color="text.secondary">{text.page}</Typography>
                  <Typography variant="body2">{selected.pagePath || "-"}</Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 0.75 }}>{text.lastSeen}</Typography>
                  <Typography variant="body2">{formatDate(selected.lastSeenAt)}</Typography>
                </Stack>
                <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
                  <Chip size="small" label={`${text.occurrences}: ${selected.occurrenceCount}`} />
                  <Chip size="small" label={labels.source(selected.source)} variant="outlined" />
                </Stack>
                <Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 0.75 }}>{text.variants}</Typography>
                  <Stack spacing={0.75}>
                    {selected.variants.length ? selected.variants.map((variant) => (
                      <Paper key={variant.id} variant="outlined" sx={{ p: 1 }}>
                        <Typography variant="body2">{variant.text}</Typography>
                        <Typography variant="caption" color="text.secondary">{variant.occurrenceCount}x</Typography>
                      </Paper>
                    )) : <Typography variant="body2" color="text.secondary">{text.noVariants}</Typography>}
                  </Stack>
                </Box>
                <Divider />
                <Stack spacing={1}>
                  <Button variant="contained" startIcon={<CheckCircleRounded />} onClick={openAnswer}>
                    {text.answerQuestion}
                  </Button>
                  {selected.status !== "REVIEWING" ? <Button variant="outlined" onClick={() => handleStatus("REVIEWING")}>{text.markReviewing}</Button> : null}
                  {selected.status !== "IGNORED" ? <Button color="inherit" onClick={() => handleStatus("IGNORED")}>{text.ignore}</Button> : <Button color="inherit" onClick={() => handleStatus("NEW")}>{text.reopen}</Button>}
                </Stack>
              </Stack>
            ) : (
              <Stack spacing={1} sx={{ py: 3, alignItems: "center", textAlign: "center" }}>
                <PsychologyAltRounded color="disabled" fontSize="large" />
                <Typography variant="body2" color="text.secondary">{text.selectQuestion}</Typography>
              </Stack>
            )}
          </CardContent>
        </Card>
      </Box>

      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
        <Chip icon={<ThumbUpAltRounded />} label={`${text.helpfulFeedback}: ${data.metrics.helpfulFeedback}`} color="success" variant="outlined" />
        <Chip icon={<ThumbDownAltRounded />} label={`${text.unhelpfulFeedback}: ${data.metrics.unhelpfulFeedback}`} color="warning" variant="outlined" />
      </Stack>

      <Dialog open={answerOpen} onClose={() => !saving && setAnswerOpen(false)} fullWidth maxWidth="md">
        <form onSubmit={handleApprove}>
          <DialogTitle>{text.answerQuestion}</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2} sx={{ pt: 0.5 }}>
              <Alert severity="info">{text.privacyNotice}</Alert>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
                <TextField label={text.questionArabic} required value={form.questionAr} onChange={(event) => updateForm("questionAr", event.target.value)} dir="rtl" />
                <TextField label={text.questionEnglish} required value={form.questionEn} onChange={(event) => updateForm("questionEn", event.target.value)} />
                <TextField label={text.answerArabic} required multiline minRows={5} value={form.answerAr} onChange={(event) => updateForm("answerAr", event.target.value)} dir="rtl" />
                <TextField label={text.answerEnglish} required multiline minRows={5} value={form.answerEn} onChange={(event) => updateForm("answerEn", event.target.value)} />
                <TextField label={text.category} value={form.category} onChange={(event) => updateForm("category", event.target.value)} />
                <TextField label={text.actionHref} helperText={text.optional} value={form.actionHref} onChange={(event) => updateForm("actionHref", event.target.value)} />
                <TextField label={text.keywordsArabic} helperText={text.keywordsHint} value={form.keywordsAr} onChange={(event) => updateForm("keywordsAr", event.target.value)} dir="rtl" />
                <TextField label={text.keywordsEnglish} helperText={text.keywordsHint} value={form.keywordsEn} onChange={(event) => updateForm("keywordsEn", event.target.value)} />
                <TextField label={text.guideImagePath} helperText={text.optional} value={form.guideImagePath} onChange={(event) => updateForm("guideImagePath", event.target.value)} sx={{ gridColumn: { sm: "1 / -1" } }} />
              </Box>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={() => setAnswerOpen(false)} disabled={saving}>{messages.actions?.cancel ?? "Cancel"}</Button>
            <Button type="submit" variant="contained" disabled={saving}>{saving ? (messages.actions?.saving ?? "Saving...") : text.approve}</Button>
          </DialogActions>
        </form>
      </Dialog>
    </Stack>
  );
}
