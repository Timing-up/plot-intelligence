#!/usr/bin/env python3
"""Sync real local Plot Intelligence workspace artifacts into web/src/data/researchData.json.

Security & Double-Blind Guardrails:
  - Whitelist-only reads from verified research artifacts under Plot/.
  - NEVER reads .env, API keys, copyrighted full texts, or Zotero absolute host paths.
  - Produces a clean, reproducible JSON snapshot with exact provenance and verification status.
"""

from __future__ import annotations

import json
import math
import re
from collections import Counter
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any

WEB_DIR = Path(__file__).resolve().parent.parent
ROOT_DIR = WEB_DIR.parent
OUT_PATH = WEB_DIR / "src" / "data" / "researchData.json"

ARCS_7 = [
    "Man in Hole",
    "Double Man in Hole",
    "Cinderella",
    "Rags to Riches",
    "Riches to Rags",
    "Oedipus",
    "Icarus",
]
TRAGIC_ARCS = {"Riches to Rags", "Oedipus", "Icarus"}
HARD_PAIRS: dict[str, set[str]] = {
    "Man in Hole": {"Double Man in Hole", "Cinderella"},
    "Double Man in Hole": {"Man in Hole", "Cinderella"},
    "Cinderella": {"Rags to Riches", "Man in Hole", "Double Man in Hole"},
    "Rags to Riches": {"Cinderella"},
    "Riches to Rags": {"Oedipus"},
    "Oedipus": {"Riches to Rags"},
    "Icarus": set(),
}

SUBTYPE_META: dict[str, dict[str, str]] = {
    "factual_detail_quantitative_mismatches": {"zh": "数量 / 数字前后打架", "category": "factual_detail", "catZh": "事实细节", "depth": "surface"},
    "timeline_plot_abandoned_plot_elements": {"zh": "埋下线索后忘收尾", "category": "timeline_plot", "catZh": "时间线与情节", "depth": "mixed"},
    "factual_detail_nomenclature_confusions": {"zh": "人名或称呼混乱", "category": "factual_detail", "catZh": "事实细节", "depth": "surface"},
    "timeline_plot_absolute_time_contradictions": {"zh": "绝对时间冲突", "category": "timeline_plot", "catZh": "时间线与情节", "depth": "surface"},
    "factual_detail_appearance_mismatches": {"zh": "外貌描写前后打架", "category": "factual_detail", "catZh": "事实细节", "depth": "surface"},
    "world_building_core_rules_violations": {"zh": "违背世界观核心规则", "category": "world_building", "catZh": "世界观", "depth": "mid"},
    "world_building_geographical_contradictions": {"zh": "地理空间位置打架", "category": "world_building", "catZh": "世界观", "depth": "surface"},
    "characterization_memory_contradictions": {"zh": "人物记忆前后矛盾", "category": "characterization", "catZh": "人物设定", "depth": "mid"},
    "timeline_plot_causeless_effects": {"zh": "无因之果 / 突兀转折", "category": "timeline_plot", "catZh": "时间线与情节", "depth": "deep"},
    "timeline_plot_causal_logic_violations": {"zh": "因果逻辑违背", "category": "timeline_plot", "catZh": "时间线与情节", "depth": "deep"},
    "narrative_style_perspective_confusions": {"zh": "人称或视角混乱", "category": "narrative_style", "catZh": "叙事风格", "depth": "mid"},
    "narrative_style_style_shifts": {"zh": "文风突变", "category": "narrative_style", "catZh": "叙事风格", "depth": "surface"},
    "world_building_social_norms_violations": {"zh": "违背社会常识或规范", "category": "world_building", "catZh": "世界观", "depth": "mid"},
    "characterization_skill_power_fluctuations": {"zh": "人物能力或战力飘忽", "category": "characterization", "catZh": "人物设定", "depth": "mid"},
    "narrative_style_tone_inconsistencies": {"zh": "语气基调脱节", "category": "narrative_style", "catZh": "叙事风格", "depth": "surface"},
    "timeline_plot_simultaneity_contradictions": {"zh": "同时发生事件冲突", "category": "timeline_plot", "catZh": "时间线与情节", "depth": "mid"},
    "characterization_knowledge_contradictions": {"zh": "人物知识 / 背景矛盾", "category": "characterization", "catZh": "人物设定", "depth": "deep"},
    "characterization_forgotten_abilities": {"zh": "忘掉已设定能力", "category": "characterization", "catZh": "人物设定", "depth": "deep"},
    "timeline_plot_duration_timeline_contradictions": {"zh": "时间间隔逻辑打架", "category": "timeline_plot", "catZh": "时间线与情节", "depth": "mid"},
}

MODEL_LABELS: dict[str, dict[str, str]] = {
    "gpt5_reasoning": {"name": "GPT-5-Reasoning", "family": "OpenAI", "tier": "frontier"},
    "gemini_25_pro": {"name": "Gemini-2.5-Pro", "family": "Google", "tier": "frontier"},
    "deepseek_v32_exp": {"name": "DeepSeek-V3.2-Exp", "family": "DeepSeek", "tier": "open"},
    "claude_sonnet_45": {"name": "Claude-Sonnet-4.5", "family": "Anthropic", "tier": "frontier"},
    "qwen3_235b_thinking": {"name": "Qwen3-235B-Thinking", "family": "Qwen", "tier": "open"},
    "superwriter": {"name": "SuperWriter (Agent)", "family": "Agent", "tier": "agent"},
    "gpt4o_1120": {"name": "GPT-4o-1120", "family": "OpenAI", "tier": "legacy"},
    "qwen3_4b_instruct_2507": {"name": "Qwen3-4B-Instruct", "family": "Qwen", "tier": "small"},
    "deepseek_r1": {"name": "DeepSeek-R1", "family": "DeepSeek", "tier": "open"},
}


def shannon_entropy(counts: Counter[str]) -> float:
    total = sum(counts.values())
    if total == 0:
        return 0.0
    return round(-sum((c / total) * math.log2(c / total) for c in counts.values() if c > 0), 3)


def parse_exp_a_calibration() -> dict[str, Any]:
    runs_dir = ROOT_DIR / "resources" / "exp_a_runs"
    models_out: list[dict[str, Any]] = []

    price_ref = {
        "deepseek-v4-flash": (0.20, 1.00),
        "deepseek-v4-flash-think": (0.20, 1.00),
        "qwen3.8-flash": (0.15, 0.80),
        "gpt-5-mini": (0.30, 1.20),
    }

    for path in sorted(runs_dir.glob("calib_*.jsonl")):
        all_rows = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
        rows = [r for r in all_rows if r.get("ok") and "gt_arc" in r]
        failed_count = len(all_rows) - len(rows)
        if not rows:
            continue
        raw_judge = rows[0].get("judge_model", path.stem.replace("calib_", ""))
        jver = rows[0].get("judge_version", "")
        judge_name = f"{raw_judge} ({jver})" if jver else raw_judge
        resolved = rows[0].get("resolved_model", raw_judge)

        n = len(rows)
        exact = 0
        soft = 0
        tragic_correct = 0
        tp_abs_errs: dict[str, list[float]] = {f"tp{i}": [] for i in range(1, 6)}
        confusion: dict[str, dict[str, int]] = {gt: {pr: 0 for pr in ARCS_7} for gt in ARCS_7}
        pred_counts: Counter[str] = Counter()
        gt_counts: Counter[str] = Counter()
        prompt_tokens = 0
        completion_tokens = 0
        reasoning_tokens = 0
        latencies: list[float] = []
        samples: list[dict[str, Any]] = []

        for r in rows:
            gt = r["gt_arc"]
            pr = r.get("story_arc", "Unknown")
            gt_counts[gt] += 1
            pred_counts[pr] += 1
            if gt in confusion and pr in confusion[gt]:
                confusion[gt][pr] += 1

            is_exact = pr == gt
            is_soft = is_exact or (pr in HARD_PAIRS.get(gt, set()))
            is_tragic_ok = (gt in TRAGIC_ARCS) == (pr in TRAGIC_ARCS)
            if is_exact:
                exact += 1
            if is_soft:
                soft += 1
            if is_tragic_ok:
                tragic_correct += 1

            n_sents = max(int(r.get("n_sents", 1)), 1)
            gt_tp = r.get("gt_tp", {})
            pr_tp = r.get("tps", {})
            for k in ("tp1", "tp2", "tp3", "tp4", "tp5"):
                if k in gt_tp and k in pr_tp:
                    tp_abs_errs[k].append(abs(float(pr_tp[k]) - float(gt_tp[k])) / n_sents)

            usage = r.get("usage", {})
            prompt_tokens += int(usage.get("prompt_tokens", 0))
            completion_tokens += int(usage.get("completion_tokens", 0))
            reasoning_tokens += int(
                (usage.get("completion_tokens_details") or {}).get("reasoning_tokens", 0)
            )
            latencies.append(float(r.get("elapsed_sec", 0.0)))

            samples.append(
                {
                    "calibId": r["calib_id"],
                    "source": r["source"],
                    "nSents": n_sents,
                    "gtArc": gt,
                    "predArc": pr,
                    "exact": is_exact,
                    "soft": is_soft,
                    "tragicMatch": is_tragic_ok,
                    "briefReason": (r.get("parsed") or {}).get("brief_reason", ""),
                    "gtTp5Pct": round(float(gt_tp.get("tp5", 0)) / n_sents * 100, 1),
                    "predTp5Pct": round(float(pr_tp.get("tp5", 0)) / n_sents * 100, 1),
                }
            )

        in_p, out_p = price_ref.get(raw_judge, (0.30, 1.20))
        est_cost_usd = round((prompt_tokens / 1e6) * in_p + (completion_tokens / 1e6) * out_p, 4)

        tp_mae_pct = {
            k: round(sum(vals) / len(vals) * 100, 2) if vals else 0.0
            for k, vals in tp_abs_errs.items()
        }
        avg_tp_mae = round(sum(tp_mae_pct.values()) / len(tp_mae_pct), 2)

        models_out.append(
            {
                "judgeModel": judge_name,
                "resolvedModel": f"{resolved} · {failed_count} 条拒答/失败" if failed_count else resolved,
                "n": n,
                "exactMatchPct": round(exact / n * 100, 1),
                "exactCount": exact,
                "softMatchPct": round(soft / n * 100, 1),
                "softCount": soft,
                "tragicBinaryPct": round(tragic_correct / n * 100, 1),
                "tragicBinaryCount": tragic_correct,
                "predEntropyBits": shannon_entropy(pred_counts),
                "gtEntropyBits": shannon_entropy(gt_counts),
                "avgTpMaePct": avg_tp_mae,
                "tpMaePct": tp_mae_pct,
                "promptTokens": prompt_tokens,
                "completionTokens": completion_tokens,
                "reasoningTokens": reasoning_tokens,
                "avgLatencySec": round(sum(latencies) / len(latencies), 2),
                "estCostUsd": est_cost_usd,
                "predDist": dict(pred_counts),
                "gtDist": dict(gt_counts),
                "confusion": confusion,
                "samples": samples,
            }
        )

    return {
        "arcs": ARCS_7,
        "status": "calibration_done",
        "note": "已完成 30 条平衡样本（15 人类 + 15 GPT-4，覆盖全 7 类弧线）的便宜裁判校准；正式生成 2026 模型样本待确认裁判校准方案后启动。",
        "models": models_out,
    }


def parse_papers_index() -> list[dict[str, Any]]:
    path = ROOT_DIR / "paper" / "index.md"
    if not path.exists():
        return []

    papers: list[dict[str, Any]] = []
    current_group = ""
    deep_read_ids = {
        "P:plotter",
        "P:doc_v2",
        "P:e2eplot",
        "P:roleplot",
        "P:plottwist",
        "P:polaris",
        "P:narrix",
        "P:narrative_state_tracking",
        "P:tian2024_human_level_narratives",
        "P:narrative_flattening",
    }
    crowded_warnings = {
        "P:plotter": "已占先：纯推理期「事件图 + 人物图 + 多裁判循环审图写剧本」",
        "P:plottwist": "已占先：维基电影情节 + 离线大模型打分 + DPO 训小模型写英文梗概",
        "P:narrative_state_tracking": "已占先：固定大纲 + 每章增量维护人物/事件/伏笔状态表降 ConStory 矛盾率",
        "P:polaris": "已占先：付费短篇 + 18 维评分卡 GRPO 端到端训 9B 写长故事",
    }
    summaries_zh = {
        "P:plotter": "ACL Findings 2026 · 双图（事件图+人物图）多智能体审图规划，仅测 50 个前提，无改稿或模型训练。",
        "P:doc_v2": "ACL 2023 · 3 层树状大纲控制 + 350M 控制器，公开了 7,000 对高质量人工偏好标注（已落地）。",
        "P:e2eplot": "arXiv 2023 · 用 Llama2 合成大纲 SFT + RLHF 提速大纲生成，但没用人类真实小说。",
        "P:roleplot": "ACL 2025 · 角色扮演中用隐空间检测「何时推进剧情」，不管因果逻辑与全局冲突。",
        "P:plottwist": "LUHME 2026 · 5k 维基电影情节 + Qwen3 DPO，完全缺专家人工评测，只做英文梗概。",
        "P:polaris": "EMNLP 2026 · 4×A100 跑 48h 训 9B 写长文，原短篇语料因版权完全不能公开且情节文笔混在一起。",
        "P:narrix": "CHI 2026 · 从范文抽局部叙事策略拖拽重混，作者承认缺跨章节全局协调与冲突解决。",
        "P:narrative_state_tracking": "arXiv 2026 · 10K–100K 词状态追踪，附录亲测指出 ConStory 裁判无错误报率高达 25%。",
        "P:storylens": "EMNLP Findings 2026 · 偏好对齐的故事改写与语境叙事丰富。",
        "P:tian2024_human_level_narratives": "EMNLP 2024 · 诊断早期 GPT-4 故事弧塌缩与高潮提前，公开 1,638 篇配对电影梗概（已落地）。",
        "P:narrative_flattening": "EMNLP 2026 · 追踪 Base→SFT→DPO→RLVR 逐步压扁主题/情感/风格，纯诊断未测情节结构且无解法。",
        "P:interpretable_narrative_mechanisms": "arXiv 2026 · 语言模型内部可解释叙事机制分析。",
        "P:genie": "arXiv 2026 · 细粒度叙事新颖性（novelty）评测指标。",
        "P:matlin2025_llm_suspense": "arXiv 2025 · 大模型与人类对故事悬念感知的一致性研究。",
        "P:wilmot2020_suspense_uncertainty": "ACL 2020 · 以不确定性降低建模短篇小说悬念的经典方法。",
        "P:readerscope": "读者反馈校准与在线受控故事生成。",
        "P:qidian_webnovel": "JOHD 2025 · 中文起点网文与多语言读者反馈语料介绍。",
        "P:rushes": "arXiv 2026 · 多元对齐人类偏好数据集。",
        "P:wang2024_personalized_alignment": "arXiv 2024 · 开放式文本生成的个性化对齐评测。",
        "P:cupid": "arXiv 2025 · 交互式个性化与语境对齐评测基准。",
        "P:knowsim": "arXiv 2026 · 基于可学习用户模拟器的信息校准评测。",
        "P:ganguly_text_aesthetics": "文本美感与趣味性自动预测基础研究。",
        "P:po_emo": "LREC 2020 · 德英诗歌审美情绪标注语料。",
        "P:nrc_vad_v2": "arXiv 2025 · 55k+ 英文词项效价/唤醒/支配度词典 v2。",
        "P:nrc_vad_v1": "ACL 2018 · 20k 英文词项 VAD 情感词典基础版。",
    }

    for line in path.read_text(encoding="utf-8").splitlines():
        if line.startswith("## "):
            current_group = re.sub(r"^##\s+[A-D]\.\s*", "", line).strip()
            current_group = re.sub(r"（\d+\s*篇）$", "", current_group).strip()
            continue
        if line.startswith("| `P:"):
            cells = [c.strip() for c in line.strip("|").split("|")]
            if len(cells) >= 7:
                pid = cells[0].strip("`")
                title = cells[1]
                author_year = cells[2]
                year_m = re.search(r"(20\d{2})", author_year)
                year = int(year_m.group(1)) if year_m else None
                url = cells[6] if cells[6].startswith("http") else ""
                papers.append(
                    {
                        "id": pid,
                        "title": title,
                        "authorYear": author_year,
                        "year": year,
                        "group": current_group,
                        "deepRead": pid in deep_read_ids,
                        "crowdedWarning": crowded_warnings.get(pid, ""),
                        "summaryZh": summaries_zh.get(pid, ""),
                        "url": url,
                    }
                )
    return papers


def build_data() -> dict[str, Any]:
    initial_audit = json.loads((ROOT_DIR / "resources" / "initial_data_audit.json").read_text(encoding="utf-8"))
    constory_audit = json.loads((ROOT_DIR / "resources" / "constory_9models_audit.json").read_text(encoding="utf-8"))

    # Transform ConStory per-model data & heatmap matrix
    all_subtypes = [item["subtype"] for item in constory_audit["aggregate_subtype_ranking"]]
    subtypes_enriched = []
    for item in constory_audit["aggregate_subtype_ranking"]:
        st = item["subtype"]
        meta = SUBTYPE_META.get(st, {"zh": st, "category": item["category"], "catZh": item["category"], "depth": "mid"})
        subtypes_enriched.append(
            {
                "id": st,
                "labelZh": meta["zh"],
                "category": item["category"],
                "categoryZh": meta["catZh"],
                "depth": meta["depth"],
                "bugs": item["bugs"],
                "sharePct": item["share_pct"],
            }
        )

    models_enriched = []
    for m in constory_audit["per_model"]:
        mid = m["model"]
        ml = MODEL_LABELS.get(mid, {"name": mid, "family": "Other", "tier": "other"})
        en_stats = m.get("en", {})
        total_words_est = max(en_stats.get("stories", m["valid_stories"]) * en_stats.get("mean_words", 1000.0), 1.0)
        subtype_cells = {}
        for st in all_subtypes:
            raw_bugs = int(m.get("by_subtype_bugs", {}).get(st, 0))
            story_pct = float(m.get("by_subtype_story_pct", {}).get(st, 0.0))
            per_10k = round(raw_bugs / total_words_est * 10000.0, 3)
            subtype_cells[st] = {
                "bugs": raw_bugs,
                "storyPct": story_pct,
                "per10kWords": per_10k,
            }
        models_enriched.append(
            {
                "id": mid,
                "name": ml["name"],
                "family": ml["family"],
                "tier": ml["tier"],
                "validStories": m["valid_stories"],
                "medianWords": round(float(en_stats.get("median_words", 0)), 0),
                "meanWords": round(float(en_stats.get("mean_words", 0)), 0),
                "buggyRatePct": m["buggy_story_rate_pct"],
                "totalBugs": m["total_bugs"],
                "avgBugsPerStory": m["avg_bugs_per_story"],
                "bugsPer10k": float(en_stats.get("bugs_per_10k_words", m["bugs_per_10k_units_all"])),
                "byTask": m.get("by_task", {}),
                "bySubtype": subtype_cells,
            }
        )
    # Sort models by bugsPer10k ascending (cleanest first)
    models_enriched.sort(key=lambda x: x["bugsPer10k"])

    # Clean sample quotes for inspection drawer (short excerpts + human audit notes)
    quote_audit_notes = {
        ("claude_sonnet_45", "20"): "人工复核判定【典型误报】：开头只是描写维修工心里想着明天要修哪几家客户的锅炉和瓷砖，用来烘托日常氛围，并非剧情伏笔，但自动检查器仍按“废弃伏笔”扣了分。",
        ("deepseek_r1", "9"): "人工复核判定【真实硬伤】：角色明确捡到神秘纸条 “Winterfell remembers. - R.”，后续全文彻底忘记回收该线索。",
        ("qwen3_4b_instruct_2507", "5"): "人工复核参考：小参数开源模型在近 5,000 词长文中高频出现前后因果或事实冲突。",
    }
    quotes_out = []
    for q in constory_audit.get("sample_quotes", []):
        entry = q.get("entry") or {}
        key = (q["model"], str(q["id"]))
        quotes_out.append(
            {
                "model": q["model"],
                "modelName": MODEL_LABELS.get(q["model"], {}).get("name", q["model"]),
                "storyId": str(q["id"]),
                "task": q.get("task", ""),
                "subtype": q["subtype"],
                "subtypeZh": SUBTYPE_META.get(q["subtype"], {}).get("zh", q["subtype"]),
                "exactQuote": (entry.get("exact_quote") or "")[:420],
                "location": entry.get("location") or "",
                "contradictionPair": entry.get("contradiction_pair") or "",
                "context": (entry.get("context") or "")[:360],
                "auditNote": quote_audit_notes.get(key, ""),
            }
        )

    # Extra verified manual inspection excerpts recorded in constory_9models_audit.md
    quotes_out.append(
        {
            "model": "claude_sonnet_45",
            "modelName": "Claude-Sonnet-4.5",
            "storyId": "227",
            "task": "manual_check",
            "subtype": "timeline_plot_causal_logic_violations",
            "subtypeZh": "因果逻辑违背",
            "exactQuote": "前文明确写信件最终没有寄出去，尾声对方却说收到了那封信。",
            "location": "手动抽查 4 条因果报错中的唯一真因果矛盾",
            "contradictionPair": "另外 3 条被归进因果类的报错实为数字打架（结婚 1 个月 vs 3 年、床位 3 张 vs 5 张、卧室 4 间 vs 3 间）。",
            "context": "来自 resources/constory_9models_audit.md 第四节人工原文质检记录。",
            "auditNote": "人工复核判定【真实因果冲突】，但同时暴露自动检查器存在严重的错类归因。",
        }
    )

    exp_a = parse_exp_a_calibration()
    papers = parse_papers_index()

    # Cross-corpus overlap matrix (real audited numbers from link.md §4 & initial_data_audit.json)
    overlap_matrix = {
        "rows": [
            {"id": "D:cmu_book_summary", "label": "CMU Book Summary", "size": "16,559 本"},
            {"id": "D:wikiplots", "label": "WikiPlots", "size": "112,936 条"},
            {"id": "D:booksum", "label": "BookSum", "size": "213 本 / 12,515 章"},
        ],
        "cols": [
            {"id": "D:wikiplots", "label": "WikiPlots", "size": "112,936 条"},
            {"id": "B:litvista", "label": "LitVISTA", "size": "100 部小说"},
            {"id": "B:narrative_discourse", "label": "Narrative-Discourse", "size": "816 人类片名"},
            {"id": "D:booksum_internal", "label": "BookSum 跨集自查", "size": "train/dev/test"},
        ],
        "cells": [
            {
                "row": "D:cmu_book_summary",
                "col": "D:wikiplots",
                "count": 12810,
                "denom": 16256,
                "pct": 78.8,
                "status": "audited",
                "severity": "high",
                "note": "按归一化书名匹配，CMU 与 WikiPlots 高达 78.8% 重合；联合使用时必须按作品归并去重。",
            },
            {
                "row": "D:cmu_book_summary",
                "col": "B:litvista",
                "count": 56,
                "denom": 100,
                "pct": 56.0,
                "status": "audited",
                "severity": "high",
                "note": "LitVISTA 100 部公版小说中 56 部出现在 CMU 摘要库里；训前必须按作品名全量剔除。",
            },
            {
                "row": "D:cmu_book_summary",
                "col": "B:narrative_discourse",
                "count": 64,
                "denom": 816,
                "pct": 7.8,
                "status": "audited",
                "severity": "medium",
                "note": "64 部人类电影原著标题与 CMU 图书库重合；用作评测集时需隔离。",
            },
            {
                "row": "D:cmu_book_summary",
                "col": "D:booksum_internal",
                "count": None,
                "denom": None,
                "pct": None,
                "status": "pending",
                "severity": "pending",
                "note": "CMU 与 BookSum 之间的书名重合尚待补跑核查脚本。",
            },
            {
                "row": "D:wikiplots",
                "col": "D:wikiplots",
                "count": None,
                "denom": None,
                "pct": None,
                "status": "self",
                "severity": "none",
                "note": "同一语料自身对角项（WikiPlots 内部同时混杂电影、剧集、小说、电子游戏）。",
            },
            {
                "row": "D:wikiplots",
                "col": "B:litvista",
                "count": 67,
                "denom": 100,
                "pct": 67.0,
                "status": "audited",
                "severity": "high",
                "note": "LitVISTA 100 部小说中 67 部在 WikiPlots 有对应条目；训前必须剔除。",
            },
            {
                "row": "D:wikiplots",
                "col": "B:narrative_discourse",
                "count": 272,
                "denom": 816,
                "pct": 33.3,
                "status": "audited",
                "severity": "high",
                "note": "三分之一（272 / 816）的 Narrative-Discourse 人类电影梗概与 WikiPlots 标题重合。",
            },
            {
                "row": "D:wikiplots",
                "col": "D:booksum_internal",
                "count": None,
                "denom": None,
                "pct": None,
                "status": "pending",
                "severity": "pending",
                "note": "WikiPlots 与 BookSum 交叉重合待正式建训练集前补查。",
            },
            {
                "row": "D:booksum",
                "col": "D:wikiplots",
                "count": None,
                "denom": None,
                "pct": None,
                "status": "pending",
                "severity": "pending",
                "note": "待按归一化书名核查 BookSum 213 本书与 WikiPlots 的交集。",
            },
            {
                "row": "D:booksum",
                "col": "B:litvista",
                "count": 37,
                "denom": 100,
                "pct": 37.0,
                "status": "audited",
                "severity": "high",
                "note": "按古腾堡书籍编号实测重合 37 部（train 29 / dev 5 / test 3），需作品级剔除。",
            },
            {
                "row": "D:booksum",
                "col": "B:narrative_discourse",
                "count": 0,
                "denom": 213,
                "pct": 0.0,
                "status": "pending",
                "severity": "low",
                "note": "BookSum 主体为古典文学名著，Narrative-Discourse 为冷门电影梗概；正式冻结前补做脚本确认。",
            },
            {
                "row": "D:booksum",
                "col": "D:booksum_internal",
                "count": 3,
                "denom": 213,
                "pct": 1.4,
                "status": "audited",
                "severity": "medium",
                "note": "按编号精确交集为 0，但模糊书名查出 3 部莎士比亚戏剧因版本编号不同跨 train/dev/test 重复！",
            },
        ],
    }

    # Research activity calendar (real dates recorded in workspace files: 2026-12-01..2026-12-02 + 33-day ACL sprint window)
    sprint_calendar = [
        {"date": "2026-11-30", "level": 1, "done": True, "events": ["明确研究定位：聚焦 Plot 本身，区分表层文笔与深层结构"]},
        {"date": "2026-12-01", "level": 4, "done": True, "events": [
            "接入 Zotero 25 篇文献软链与 paper/index.md",
            "下载落地 CMU Book Summary、WikiPlots、BookSum 三大真实语料",
            "落地 DOC V2 (7,000 对)、LitVISTA (100 部)、Narrative-Discourse (1,638 篇)",
            "归档 19 轮先导探索对话（《荒凉山庄》与形式化工具箱）",
        ]},
        {"date": "2026-12-02", "level": 4, "done": True, "events": [
            "修订 ACL 2027 5 周研究计划 PLAN.md v2.1",
            "完成首轮本地真实语料体检（initial_data_audit.json）",
            "拉取并分析 ConStory-Bench 9 模型 17,707 篇长故事（6,378 条报错）与原文抽查",
            "完成 10 篇核心 Plot 论文精读横向对比与防撞车分析",
            "测通双网关 API 客户端并完成实验 A 裁判校准（DeepSeek-V4-Flash & GPT-5-Mini 各 30 条）",
        ]},
        {"date": "2026-12-03", "level": 0, "done": False, "milestone": "Exp A 裁判复盘", "events": ["复盘实验 A 裁判校准偏差，确定正式评测口径并试跑 2026 新模型生成"]},
        {"date": "2026-12-04", "level": 0, "done": False, "events": ["核查中文评测集 LOT 或网文语料可用性"]},
        {"date": "2026-12-05", "level": 0, "done": False, "events": ["启动 H4 跨体裁 20–30 条真实样本多粒度表征试测"]},
        {"date": "2026-12-06", "level": 0, "done": False, "events": ["完成公开评测脚手架冒烟跑通"]},
        {"date": "2026-12-07", "level": 0, "done": False, "milestone": "Gate 1A", "events": ["阶段卡点 Gate 1A：跨体裁数据与表征就绪"]},
        {"date": "2026-12-08", "level": 0, "done": False, "events": ["冻结 50–100 条 dev/audit 分层审计样本池"]},
        {"date": "2026-12-09", "level": 0, "done": False, "events": ["H1 实测：真实 vs 多模型情节结构差距与多样性"]},
        {"date": "2026-12-10", "level": 0, "done": False, "events": ["H2 实测：真实小说跨段因果、伏笔与认知隔离误差"]},
        {"date": "2026-12-11", "level": 0, "done": False, "events": ["H3 实测：真实多方冲突改稿回归与裁判去偏验证"]},
        {"date": "2026-12-12", "level": 0, "done": False, "events": ["汇总 H1–H3 跨家族定量审计结果"]},
        {"date": "2026-12-13", "level": 0, "done": False, "events": ["撰写多假说实证审计报告"]},
        {"date": "2026-12-14", "level": 0, "done": False, "milestone": "Gate 1B", "events": ["阶段卡点 Gate 1B：按实测证据强弱在路线 A/B/C 中锁定唯一主线"]},
        {"date": "2026-12-15", "level": 0, "done": False, "events": ["完成作品级防污染最终核查与数据定版"]},
        {"date": "2026-12-16", "level": 0, "done": False, "events": ["启动锁定主线的全量实验 / 训练 / 基准构建"]},
        {"date": "2026-12-17", "level": 0, "done": False, "events": ["主实验推进与中间监控"]},
        {"date": "2026-12-18", "level": 0, "done": False, "events": ["跨基座模型对照跑数"]},
        {"date": "2026-12-19", "level": 0, "done": False, "events": ["补齐主表关键指标与多样性同报"]},
        {"date": "2026-12-20", "level": 0, "done": False, "events": ["主表复验与误差分析"]},
        {"date": "2026-12-21", "level": 0, "done": False, "milestone": "Gate 2", "events": ["阶段卡点 Gate 2：冻结全量主结果、数据与模型版本"]},
        {"date": "2026-12-22", "level": 0, "done": False, "events": ["冻结 100–120 组双盲人工评测样本与标注指南"]},
        {"date": "2026-12-23", "level": 0, "done": False, "events": ["启动论文 Method / Setup / Main Results 起草与消融实验"]},
        {"date": "2026-12-24", "level": 0, "done": False, "events": ["跨题材泛化与固定不同 Writer 稳健性实验"]},
        {"date": "2026-12-25", "level": 0, "done": False, "events": ["典型案例图与可视化图表绘制"]},
        {"date": "2026-12-26", "level": 0, "done": False, "events": ["推进双盲人工标注回收与一致性统计"]},
        {"date": "2026-12-27", "level": 0, "done": False, "events": ["完成双盲人评显著性检验与自动指标相关性分析"]},
        {"date": "2026-12-28", "level": 0, "done": False, "milestone": "合规核查", "events": ["ARR 合规检查日：OpenReview、ORCID、单位履历与审稿人资格确认"]},
        {"date": "2026-12-29", "level": 0, "done": False, "events": ["论文全稿整合（8 页长文或 4 页短文）"]},
        {"date": "2026-12-30", "level": 0, "done": False, "events": ["补写 Limitations、Ethical Considerations 与 Appendix"]},
        {"date": "2026-12-31", "level": 0, "done": False, "events": ["按需完成最后 1–2 个轻量补强实验"]},
        {"date": "2027-01-01", "level": 0, "done": False, "events": ["全文语言润色与排版核校"]},
        {"date": "2027-01-02", "level": 0, "done": False, "events": ["严格双盲匿名检查，打包最小复现脚本"]},
        {"date": "2027-01-03", "level": 0, "done": False, "milestone": "预上传", "events": ["缓冲日：提前 24 小时预上传稳定版 PDF"]},
        {"date": "2027-01-04", "level": 0, "done": False, "milestone": "ARR 截稿", "events": ["ACL 2027 (ARR Jan 2027) 最终截稿 23:59 AoE；48h 内交 Responsible NLP Checklist"]},
    ]

    # Datasets & Benchmarks catalog (from link.md + verified local schema inspection)
    datasets = [
        {
            "id": "D:booksum",
            "name": "BookSum",
            "spineTag": "213 本 · 12.5k 章",
            "coverColor": "#1d5b79",
            "kind": "dataset",
            "direction": "Data",
            "status": "partial",
            "statusZh": "语料已落地",
            "scale": "12,515 章节行 / 213 本书 (369 MB)",
            "scaleScore": 84,
            "license": "BSD-3 / 公版原著",
            "usage": "单章原文中位数 2,773 词对照人工摘要 271 词（约 10:1 压缩比），是多粒度情节提取与跨章对照的核心语料。",
            "caveat": "按编号跨集 0 泄露，但模糊书名查出 3 部莎士比亚戏剧跨 train/dev/test 重复，正式切分须按书名归并。",
            "url": "https://github.com/salesforce/booksum",
            "schemaVerified": True,
            "formatBadge": "CSV · 17 列 (train/dev/test)",
            "metrics": [
                {"label": "唯一书-章对", "value": "6,273"},
                {"label": "原文中位词数", "value": "2,773"},
                {"label": "摘要压缩比", "value": "10 : 1"},
            ],
            "splits": [
                {"label": "train", "value": 9600, "pct": 76.7, "color": "var(--navy)"},
                {"label": "dev", "value": 1484, "pct": 11.9, "color": "var(--teal)"},
                {"label": "test", "value": 1431, "pct": 11.4, "color": "var(--ochre)"},
            ],
            "flowNodes": [
                {"title": "公版小说整章", "sub": "chapter (~2,773 词)"},
                {"title": "多导读源对齐", "sub": "CliffNotes / SparkNotes"},
                {"title": "人工章节摘要", "sub": "summary_text (~271 词)"},
                {"title": "文学分析批注", "sub": "summary_analysis"},
            ],
            "schemaFields": [
                {"name": "bid", "type": "str", "role": "主键", "desc": "Gutenberg 书籍编号（注意同书不同版本可能多 bid）"},
                {"name": "book_id", "type": "str", "role": "标识", "desc": "书名与章节区间标识（如 The Last of the Mohicans.chapters 1-2）"},
                {"name": "is_aggregate", "type": "bool", "role": "标记", "desc": "是否为多章合并摘要（共 1,959 行为 True）"},
                {"name": "source", "type": "enum", "role": "来源", "desc": "人工摘要来源站点（cliffnotes / sparknotes 等）"},
                {"name": "chapter", "type": "text", "role": "输入", "desc": "小说章节完整英文原文（中位 2,773 词）"},
                {"name": "summary_text", "type": "text", "role": "目标", "desc": "人工撰写的章节情节摘要（中位 271 词）"},
                {"name": "summary_analysis", "type": "text", "role": "辅助", "desc": "对应章节的文学解析与主题评述"},
            ],
            "samplePreview": '{\n  "bid": "27681",\n  "is_aggregate": true,\n  "source": "cliffnotes",\n  "book_id": "The Last of the Mohicans.chapters 1-2",\n  "chapter_length": 6471,\n  "summary_length": 388,\n  "analysis_length": 473\n}',
        },
        {
            "id": "D:cmu_book_summary",
            "name": "CMU Book Summary",
            "spineTag": "16,559 本",
            "coverColor": "#2b6e58",
            "kind": "dataset",
            "direction": "Data",
            "status": "linked",
            "statusZh": "已落地",
            "scale": "16,559 本英文图书摘要 (41 MB)",
            "scaleScore": 64,
            "license": "CC BY-SA 3.0",
            "usage": "跨题材情节模式统计与题材分层抽样（科幻奇幻 46.8%，悬疑推理犯罪惊悚 18.8%）。",
            "caveat": "22.5% 缺失题材标签；且与 WikiPlots 重合 12,810 部（78.8%），联合使用必须按归一化书名去重。",
            "url": "https://www.cs.cmu.edu/~dbamman/booksummaries.html",
            "schemaVerified": True,
            "formatBadge": "TSV · 7 列无表头文本",
            "metrics": [
                {"label": "总图书数", "value": "16,559"},
                {"label": "含题材标签", "value": "12,841"},
                {"label": "悬疑犯罪占比", "value": "18.8%"},
            ],
            "splits": [
                {"label": "科幻/奇幻", "value": 6011, "pct": 46.8, "color": "var(--navy)"},
                {"label": "悬疑/犯罪", "value": 2410, "pct": 18.8, "color": "var(--vermilion)"},
                {"label": "其他文学题材", "value": 4420, "pct": 34.4, "color": "var(--teal)"},
            ],
            "flowNodes": [
                {"title": "维基/Freebase ID", "sub": "唯一条目索引"},
                {"title": "书名 / 作者 / 出版日", "sub": "作品级去重锚点"},
                {"title": "题材 JSON 字典", "sub": "多标签 Freebase 题材"},
                {"title": "全书情节摘要", "sub": "纯文本英文情节主干"},
            ],
            "schemaFields": [
                {"name": "col[0] wiki_id", "type": "str", "role": "主键", "desc": "Wikipedia 页面数字编号（如 620）"},
                {"name": "col[1] freebase_id", "type": "str", "role": "主键", "desc": "Freebase 实体 ID（如 /m/0hhy）"},
                {"name": "col[2] title", "type": "str", "role": "标识", "desc": "图书标题（如 Animal Farm）"},
                {"name": "col[3] author", "type": "str", "role": "元信息", "desc": "作者姓名（部分条目为空）"},
                {"name": "col[4] pub_date", "type": "date", "role": "元信息", "desc": "出版日期（如 1945-08-17）"},
                {"name": "col[5] genres_json", "type": "json", "role": "标签", "desc": "题材映射 JSON（22.5% 条目为空串）"},
                {"name": "col[6] plot_summary", "type": "text", "role": "正文", "desc": "全书情节摘要文本"},
            ],
            "samplePreview": '620 \\t /m/0hhy \\t Animal Farm \\t George Orwell \\t 1945-08-17\n  genres: {"/m/016lj8": "Roman à clef", "/m/06nbt": "Satire"}\n  plot:   "Old Major, the old boar on the Manor Farm, calls..."',
        },
        {
            "id": "D:wikiplots",
            "name": "WikiPlots",
            "spineTag": "112,936 条",
            "coverColor": "#2e4f6e",
            "kind": "dataset",
            "direction": "Data",
            "status": "partial",
            "statusZh": "语料已落地",
            "scale": "112,936 条作品情节 (223 MB)",
            "scaleScore": 100,
            "license": "Wikipedia CC BY-SA",
            "usage": "十万级大规模情节语料库，用于宏观情节模式挖掘、结构统计与跨媒介对照。",
            "caveat": "混杂电影、剧集、游戏与小说；与 CMU 重 12,810 部、与 LitVISTA 重 67 部、与 Narrative-Discourse 重 272 部。",
            "url": "https://github.com/markriedl/WikiPlots",
            "schemaVerified": True,
            "formatBadge": "双平行纯文本 (titles + plots)",
            "metrics": [
                {"label": "作品总数", "value": "112,936"},
                {"label": "文本体量", "value": "223 MB"},
                {"label": "与 CMU 重合", "value": "12,810"},
            ],
            "splits": [
                {"label": "WikiPlots 独有作品", "value": 100126, "pct": 88.7, "color": "var(--navy)"},
                {"label": "与 CMU 重合", "value": 12810, "pct": 11.3, "color": "var(--ochre)"},
            ],
            "flowNodes": [
                {"title": "titles 文件", "sub": "每行 1 个作品名"},
                {"title": "顺序一一对齐", "sub": "按 <EOS> 分段索引"},
                {"title": "plots 文件", "sub": "每句一行，空/<EOS> 隔篇"},
            ],
            "schemaFields": [
                {"name": "titles[i]", "type": "str", "role": "主键", "desc": "第 i 篇作品的维基词条标题（含类型后缀如 (novel)）"},
                {"name": "plots block[i]", "type": "list[str]", "role": "正文", "desc": "按句拆行的情节正文，篇与篇之间以 <EOS> 分隔"},
            ],
            "samplePreview": '# titles (line 1)\nAnimal Farm\n\n# plots (sentences before <EOS>)\n1. Old Major, the old boar on the Manor Farm, summons...\n2. When Major dies, two young pigs, Snowball and Napoleon...\n<EOS>',
        },
        {
            "id": "D:pg19",
            "name": "PG-19",
            "spineTag": "28,752 部",
            "coverColor": "#53687e",
            "kind": "dataset",
            "direction": "Data",
            "status": "planned",
            "statusZh": "候选待拉取",
            "scale": "28,752 部完整英文书籍",
            "scaleScore": 90,
            "license": "公版书籍（1919 年前）",
            "usage": "全书级长篇完整小说候选语料，需筛除词典/历史/论文等非小说书籍。",
            "caveat": "尚未本地拉取；接入前须按书名与文本指纹与 BookSum / LitVISTA 隔离防污染。",
            "url": "https://github.com/google-deepmind/pg19",
            "schemaVerified": False,
            "formatBadge": "待拉取核实 (预期文本 + metadata.csv)",
            "metrics": [
                {"label": "预计书目", "value": "28,752"},
                {"label": "平均长度", "value": "~69k 词"},
                {"label": "本地状态", "value": "待下载"},
            ],
            "splits": [
                {"label": "待拉取筛选小说切片", "value": 100, "pct": 100, "color": "var(--ink-4)"},
            ],
            "flowNodes": [
                {"title": "metadata.csv", "sub": "书名 / 年份 / 链接"},
                {"title": "非小说过滤", "sub": "剔除工具书与文集"},
                {"title": "完整全书正文", "sub": "长程情节提取输入"},
            ],
            "schemaFields": [
                {"name": "short_book_title", "type": "str", "role": "预期", "desc": "公版书标题（待拉取核实实际列名）"},
                {"name": "publication_date", "type": "int", "role": "预期", "desc": "出版年份（1919 年前公版）"},
                {"name": "text", "type": "text", "role": "预期", "desc": "完整书籍纯文本"},
            ],
            "samplePreview": '// 状态：planned（尚未本地下载）\n// 预期结构依据 DeepMind PG-19 官方数据卡，拉取后自动核实更新。',
        },
        {
            "id": "D:guofeng_webnovel",
            "name": "GuoFeng Webnovel",
            "spineTag": "中英网文",
            "coverColor": "#5f5b8a",
            "kind": "dataset",
            "direction": "Data",
            "status": "planned",
            "statusZh": "需学术审批",
            "scale": "中英双语现代网络小说章节",
            "scaleScore": 54,
            "license": "学术表单审批",
            "usage": "补齐现代中文网文的强钩子、高频反转、升级流与跨语言情节切片。",
            "caveat": "需提交学术申请表审批，暂未落地；后续将与 Qidian-Webnovel 一并评估防重复。",
            "url": "https://github.com/longyuewangdcu/GuoFeng-Webnovel",
            "schemaVerified": False,
            "formatBadge": "待审批拉取 (预期中英双语章节)",
            "metrics": [
                {"label": "语言", "value": "中 / 英"},
                {"label": "题材特征", "value": "现代网文"},
                {"label": "本地状态", "value": "待审批"},
            ],
            "splits": [
                {"label": "待审批通过后核实切分", "value": 100, "pct": 100, "color": "var(--ink-4)"},
            ],
            "flowNodes": [
                {"title": "中文网文原章", "sub": "强冲突 / 章末钩子"},
                {"title": "英文平行译文", "sub": "跨语言叙事对照"},
                {"title": "作品级划分", "sub": "按书名防跨集泄露"},
            ],
            "schemaFields": [
                {"name": "book_id / chapter_id", "type": "str", "role": "预期", "desc": "网文作品与章节编号"},
                {"name": "zh_text / en_text", "type": "text", "role": "预期", "desc": "中英平行网文章节文本"},
            ],
            "samplePreview": '// 状态：planned（需学术表单审批后下载）\n// 落地后将由 sync_research_data.py 核实并更新真实字段。',
        },
        {
            "id": "D:imsdb",
            "name": "IMSDB 电影剧本",
            "spineTag": "分场剧本",
            "coverColor": "#7c5c4b",
            "kind": "dataset",
            "direction": "Data",
            "status": "planned",
            "statusZh": "待核实许可",
            "scale": "电影剧本分场与动作对话",
            "scaleScore": 44,
            "license": "版权与许可待核实",
            "usage": "天然带有分场标题、出场人物和纯动作对话，适合抽样检验多方冲突改稿（H3）。",
            "caveat": "剧本受版权限制，后续如使用仅保留抽取脚本与统计特征，绝不二次分发原文。",
            "url": "",
            "schemaVerified": False,
            "formatBadge": "待核实许可 (预期分场剧本)",
            "metrics": [
                {"label": "结构特点", "value": "分场+对白"},
                {"label": "对应假说", "value": "H3 / H4"},
                {"label": "合规约束", "value": "只留脚本"},
            ],
            "splits": [
                {"label": "版权合规审查中", "value": 100, "pct": 100, "color": "var(--ink-4)"},
            ],
            "flowNodes": [
                {"title": "场景头 (INT/EXT)", "sub": "天然时间与地点锚点"},
                {"title": "角色与动作行", "sub": "显式在场人物账本"},
                {"title": "多方博弈切片", "sub": "H3 改稿冲突检验"},
            ],
            "schemaFields": [
                {"name": "scene_heading", "type": "str", "role": "预期", "desc": "内景/外景与地点时间标识"},
                {"name": "characters", "type": "list[str]", "role": "预期", "desc": "当前场次出场人物列表"},
                {"name": "action / dialogue", "type": "text", "role": "预期", "desc": "动作描写与角色对白"},
            ],
            "samplePreview": '// 状态：planned（下载源与版权合规核查中）\n// 若受限则仅以本地脚本提取结构特征，不外发原文。',
        },
        {
            "id": "B:constory_bench",
            "name": "ConStory-Bench",
            "spineTag": "9模型 · 17.7k篇",
            "coverColor": "#a83d32",
            "kind": "benchmark",
            "direction": "Evaluation",
            "status": "partial",
            "statusZh": "已落 9 模型评测",
            "scale": "2,000 提示词 + 17,707 篇长故事 (574 MB)",
            "scaleScore": 96,
            "license": "MIT",
            "usage": "评测长篇故事 19 类一致性错误，并用于诊断现有自动检查器的表层偏向与高误报盲区。",
            "caveat": "实测 0 条纯中文故事（12 条标 zh 正文仍是英文）；官方裁判无错段误报率约 25% 且 79% 报错为表层事实。",
            "url": "https://huggingface.co/datasets/jayden8888/ConStory-Bench",
            "schemaVerified": True,
            "formatBadge": "Parquet + 9 份 CSV (每份 25 列)",
            "metrics": [
                {"label": "有效生成故事", "value": "17,707"},
                {"label": "检出报错总数", "value": "6,379"},
                {"label": "错误细分类目", "value": "5 大类 19 小类"},
            ],
            "splits": [
                {"label": "事实细节报错", "value": 2867, "pct": 44.9, "color": "var(--vermilion)"},
                {"label": "时间线与情节", "value": 2426, "pct": 38.0, "color": "var(--ochre)"},
                {"label": "世界观/人物/风格", "value": 1086, "pct": 17.1, "color": "var(--navy)"},
            ],
            "flowNodes": [
                {"title": "2,000 条长文 Prompt", "sub": "生成/续写/扩写/补全"},
                {"title": "9 模型长故事正文", "sub": "690 – 9,272 词"},
                {"title": "ConStory-Checker", "sub": "19 列结构化 JSON 报错"},
            ],
            "schemaFields": [
                {"name": "id", "type": "int", "role": "主键", "desc": "题目编号 (0..1999)"},
                {"name": "language", "type": "enum", "role": "标记", "desc": "标称 en (1,988) / zh (12，实测正文仍全英文)"},
                {"name": "task_type", "type": "enum", "role": "任务", "desc": "generation / continuation / expansion / completion"},
                {"name": "prompt", "type": "text", "role": "输入", "desc": "长故事写作提示词"},
                {"name": "<model>_story", "type": "text", "role": "输出", "desc": "对应模型生成的长篇故事正文"},
                {"name": "19 error columns", "type": "json[]", "role": "评测", "desc": "每列含 exact_quote / location / contradiction_pair / context"},
            ],
            "samplePreview": '{\n  "id": 20, "language": "en", "task_type": "expansion",\n  "timeline_plot_abandoned_plot_elements": [{\n    "location": "Part One: The Stop, paragraph 2",\n    "exact_quote": "…his mind already on the job list…",\n    "contradiction_pair": null\n  }]\n}',
        },
        {
            "id": "B:doc_v2",
            "name": "DOC V2 人工偏好",
            "spineTag": "7,000 对人评",
            "coverColor": "#126e73",
            "kind": "benchmark",
            "direction": "Evaluation",
            "status": "partial",
            "statusZh": "数据与论文已落地",
            "scale": "7,000 对同前提情节人工对比 (62.4 MB)",
            "scaleScore": 78,
            "license": "Apache 2.0",
            "usage": "每条含 Q1–Q6 多维人类选择与中位数 61 词手写理由，是校准自动裁判与人类审美最扎实的数据。",
            "caveat": "仅英文、基于早期大纲系统生成；其中 Q6（结局）选项合并了平局，分析一致率时须区分全量与决胜子集。",
            "url": "https://github.com/facebookresearch/doc-storygen-v2",
            "schemaVerified": True,
            "formatBadge": "JSON Array · 7,000 条 × 13 键",
            "metrics": [
                {"label": "人工对比对数", "value": "7,000"},
                {"label": "理由中位词数", "value": "61 词"},
                {"label": "人物牵挂提及", "value": "60.8%"},
            ],
            "splits": [
                {"label": "Q1 选 B", "value": 2908, "pct": 41.5, "color": "var(--teal)"},
                {"label": "Q1 选 A", "value": 2233, "pct": 31.9, "color": "var(--navy)"},
                {"label": "都不好", "value": 1030, "pct": 14.7, "color": "var(--vermilion)"},
                {"label": "都好", "value": 829, "pct": 11.9, "color": "var(--ochre)"},
            ],
            "flowNodes": [
                {"title": "同一前提 Premise", "sub": "控制题材与起点一致"},
                {"title": "双情节大纲对照", "sub": "plan1 (A) vs plan2 (B)"},
                {"title": "Q1 / Q3–Q6 打分", "sub": "有趣/改编/悬念/人物/结局"},
                {"title": "Q2 人类手写理由", "sub": "中位 61 词定性证据"},
            ],
            "schemaFields": [
                {"name": "id / worker_id", "type": "int/str", "role": "主键", "desc": "样本序号与匿名标注员编号"},
                {"name": "premise", "type": "text", "role": "输入", "desc": "两份候选情节共享的初始故事前提"},
                {"name": "plan1 / plan2", "type": "text", "role": "对象", "desc": "待盲评对比的两份完整情节大纲"},
                {"name": "Q1 (overall)", "type": "enum", "role": "主标签", "desc": "整体更有趣（A / B / BOTH / NEITHER）"},
                {"name": "Q2 (rationale)", "type": "text", "role": "证据", "desc": "人类标注员手写为什么选 A/B 的自由理由"},
                {"name": "Q3–Q6", "type": "enum", "role": "分维度", "desc": "适合改编(Q3)、悬念(Q4)、人物牵挂(Q5)、结局(Q6)"},
            ],
            "samplePreview": '{\n  "id": 1024, "premise": "<shared premise>",\n  "plan1": "<plot A>", "plan2": "<plot B>",\n  "Q1_overall": "B",\n  "Q2_rationale": "61 words median human explanation...",\n  "Q3_book_movie": "B", "Q4_suspense": "B", "Q5_characters": "B"\n}',
        },
        {
            "id": "B:narrative_discourse",
            "name": "Narrative-Discourse",
            "spineTag": "1,638 篇 · 439 精标",
            "coverColor": "#a86416",
            "kind": "benchmark",
            "direction": "Evaluation",
            "status": "partial",
            "statusZh": "数据与论文已落地",
            "scale": "1,638 篇配对电影梗概 + 439 篇专家精标 (8.1 MB)",
            "scaleScore": 66,
            "license": "Apache 2.0",
            "usage": "提供 7 类 Vonnegut 故事弧线与 5 个转折点标准真值；当前正作为实验 A 的校准与对比锚点。",
            "caveat": "原配对模型为 2024 早期 GPT-4；其中 272 个人类电影片名与 WikiPlots 重合，训测隔离须剔除。",
            "url": "https://github.com/PlusLabNLP/Narrative-Discourse",
            "schemaVerified": True,
            "formatBadge": "3 份关联 JSON (narratives / tp / arc)",
            "metrics": [
                {"label": "配对总梗概", "value": "1,638"},
                {"label": "专家精标子集", "value": "439"},
                {"label": "人类/GPT 弧熵", "value": "2.54 vs 2.02"},
            ],
            "splits": [
                {"label": "Human 专家精标", "value": 202, "pct": 46.0, "color": "var(--navy)"},
                {"label": "GPT-4 专家精标", "value": 237, "pct": 54.0, "color": "var(--ochre)"},
            ],
            "flowNodes": [
                {"title": "narratives.json", "sub": "source + title + 分句列表"},
                {"title": "ground_truth_tp.json", "sub": "tp1..tp5 专家句号坐标"},
                {"title": "ground_truth_arc.json", "sub": "7 类故事弧线真值"},
            ],
            "schemaFields": [
                {"name": "narr_id", "type": "str", "role": "主键", "desc": "跨 3 个 JSON 文件对齐的唯一数字键（如 37983551）"},
                {"name": "source", "type": "enum", "role": "分组", "desc": "Human（维基冷门电影）或 GPT（配对生成）"},
                {"name": "synopsis", "type": "list[str]", "role": "正文", "desc": "已分好句的英文电影情节梗概（中位 34 句）"},
                {"name": "tp1 .. tp5", "type": "float", "role": "节奏标签", "desc": "5 个专家转折点句号（均值 13%→89.2%）"},
                {"name": "story_arc", "type": "enum(7)", "role": "走向标签", "desc": "Man in Hole / Cinderella / Oedipus / Icarus 等 7 类"},
            ],
            "samplePreview": '// Key: "37983551"\n{\n  "source": "GPT", "title": "Chords of Joy (2020 Film)",\n  "synopsis": ["<sent 1>", "...", "<sent 34>"],\n  "gt_tp": {"tp1": 5.0, "tp2": 7.0, "tp3": 19.0, "tp4": 23.0, "tp5": 26.0},\n  "gt_arc": "Man in Hole"\n}',
        },
        {
            "id": "B:litvista",
            "name": "LitVISTA",
            "spineTag": "100 部 · 7.7k 节点",
            "coverColor": "#355c7d",
            "kind": "benchmark",
            "direction": "Evaluation",
            "status": "partial",
            "statusZh": "已落地",
            "scale": "100 部公版小说 / 7,703 事件锚点 (2.3 MB)",
            "scaleScore": 52,
            "license": "MIT",
            "usage": "专家标注叙事功能（驱动/呼应/暂停）与事件父节点依赖树，用于测量真实长篇叙事依赖跨度。",
            "caveat": "test 集有 1 篇空 .ann 文件；且与 BookSum/CMU/WikiPlots 分别重合 37/56/67 部，训前必剔除。",
            "url": "https://huggingface.co/datasets/VivldArc/VISTA",
            "schemaVerified": True,
            "formatBadge": "Brat 平行文件 (.txt + .ann TSV)",
            "metrics": [
                {"label": "事件锚点", "value": "7,703"},
                {"label": "有效依赖边", "value": "7,604"},
                {"label": "跨度中位/最大", "value": "57 / 10.6k 字"},
            ],
            "splits": [
                {"label": "train (80)", "value": 80, "pct": 80.0, "color": "var(--navy)"},
                {"label": "val (10)", "value": 10, "pct": 10.0, "color": "var(--teal)"},
                {"label": "test (10)", "value": 10, "pct": 10.0, "color": "var(--ochre)"},
            ],
            "flowNodes": [
                {"title": "公版小说章节 (.txt)", "sub": "LitBank 经典英文文本"},
                {"title": "事件锚点与跨度", "sub": "Impulse / Resonance / Pause"},
                {"title": "父节点依赖边", "sub": "98.6% 回指前文，4.7% ≥1k 字符"},
            ],
            "schemaFields": [
                {"name": "col[0] node_id", "type": "int", "role": "主键", "desc": "当前章节内的事件节点编号 (0..N)"},
                {"name": "col[1] role", "type": "enum(3)", "role": "功能", "desc": "Impulse (17.3%) / Resonance (77.7%) / Pause (4.9%)"},
                {"name": "col[2] char_span", "type": "int,int", "role": "定位", "desc": "在 .txt 原文中的起止字符偏移（如 376,381）"},
                {"name": "col[3] trigger", "type": "str", "role": "文本", "desc": "触发该叙事节点的关键词或短语"},
                {"name": "col[4] parent_id", "type": "int", "role": "图结构", "desc": "所依赖的前文/后文父节点编号（构成叙事树）"},
            ],
            "samplePreview": '# train/1023_bleak_house_brat.ann (TSV)\n0 \\t Resonance \\t 376,381 \\t Smoke     \\t 49\n1 \\t Resonance \\t 382,390 \\t lowering  \\t 0\n2 \\t Resonance \\t 436,443 \\t drizzle   \\t 1\n3 \\t Pause     \\t 689,697 \\t jostling  \\t 2',
        },
        {
            "id": "B:lot",
            "name": "LOT 中文故事基准",
            "spineTag": "中文故事评测",
            "coverColor": "#6f4e7c",
            "kind": "benchmark",
            "direction": "Evaluation",
            "status": "planned",
            "statusZh": "待接入",
            "scale": "中文故事理解与大纲引导生成",
            "scaleScore": 42,
            "license": "开源（待核查）",
            "usage": "补齐 ConStory-Bench 实际无纯中文故事的缺口，覆盖中文情节补全、事件排序与大纲生成。",
            "caveat": "尚未本地下载验证最新基线与任务格式，计划 Week 1 末核实接入。",
            "url": "https://github.com/thu-coai/LOT-LongLM",
            "schemaVerified": False,
            "formatBadge": "待接入核实 (预期 4 项中文子任务 JSON)",
            "metrics": [
                {"label": "语言", "value": "纯中文"},
                {"label": "子任务", "value": "理解 + 生成"},
                {"label": "本地状态", "value": "待接入"},
            ],
            "splits": [
                {"label": "Cloze / SenPos / PlotCom / OutGen", "value": 100, "pct": 100, "color": "var(--ink-4)"},
            ],
            "flowNodes": [
                {"title": "Cloze & SenPos", "sub": "情节完形与事件排序"},
                {"title": "PlotCom", "sub": "中间缺失情节补全"},
                {"title": "OutGen", "sub": "大纲引导中文故事生成"},
            ],
            "schemaFields": [
                {"name": "outline / context", "type": "text", "role": "预期", "desc": "中文故事大纲或上下文片段"},
                {"name": "target / label", "type": "text/int", "role": "预期", "desc": "正确情节选项、句子顺序或目标故事"},
            ],
            "samplePreview": '// 状态：planned（待从 thu-coai/LOT-LongLM 接入核实）\n// 接入后将自动替换本地实测的切分规模与真实字段结构。',
        },
    ]

    # Four hypotheses & three equal candidate routes (from PLAN.md v2.1)
    hypotheses = [
        {
            "id": "H1",
            "title": "人类真实情节 vs. 模型生成情节的结构分布差距",
            "plainQuestion": "把 2026 年的新一代大模型放进真实电影/小说里测，它们还会像早期 GPT-4 那样扎堆写“先遇挫再大团圆”、把高潮提前并留长尾巴吗？",
            "status": "in_progress",
            "statusZh": "部分实测 + 实验 A 校准中",
            "verifiedSignal": "早期 GPT-4 上已测出强烈塌缩（熵 2.024 vs 人类 2.541；51.1% 扎堆 Man in Hole；高潮提前 11.6%）。实验 A 已完成 2 个低价裁判 30 条校准。",
            "unverifiedGap": "2025–2026 新一代旗舰/开源模型（DeepSeek-V4、Qwen3.8、GPT-5 等）在同口径下是否依然塌缩，尚未跑完生成与评测。",
            "supportsRoutes": ["A", "B"],
            "progressPct": 45,
        },
        {
            "id": "H2",
            "title": "真实长文中的长程因果、伏笔与人物认知隔离误差",
            "plainQuestion": "跳出人工编造的小推理题，在真实长篇小说里，模型到底有多容易弄丢伏笔、写出无因之果，或者让角色“提前知道自己不该知道的秘密”？",
            "status": "in_progress",
            "statusZh": "已完成 ConStory 9 模型审计",
            "verifiedSignal": "17,707 篇长故事里，GPT-5 表层错误已压到 0.11 错/万词，但 Claude-4.5 (29.6%)、SuperWriter (28.4%)、Qwen3-4B (48.2%) 仍高频犯错；现有检查器只抓表层（79%），深层信息差报出 0 条。",
            "unverifiedGap": "信息差穿帮报出 0 条，是因为自由写故事本来很少写秘密博弈，还是自动检查器根本抓不出来？尚未人工抽检正文定论。",
            "supportsRoutes": ["B", "C"],
            "progressPct": 40,
        },
        {
            "id": "H3",
            "title": "多方冲突改稿时的“修东坏西”回归与裁判偏置",
            "plainQuestion": "先导对话里在手写推理题上看到“改好一处剧情把前面本来对的设定改坏”，以及自动裁判选择性挑证据——这在真实多方冲突小说里普遍吗？",
            "status": "pending",
            "statusZh": "待真实语料检验（仅手写猜想）",
            "verifiedSignal": "文献与抽查已证实裁判偏置确实存在（NSTAgent 实测 ConStory 无错误报 25%；我们校准发现便宜裁判显著偏向正能量弧线）。",
            "unverifiedGap": "多轮改稿引发的连环改坏率，目前只在单个模型的两道手写短题里见过，尚未在真实抽样的冲突小说章节上测过，不能当作既定结论。",
            "supportsRoutes": ["B", "C"],
            "progressPct": 20,
        },
        {
            "id": "H4",
            "title": "多粒度情节表征在真实小说上的可抽取与一致度",
            "plainQuestion": "如果把真实小说拆成「传统大纲」「因果冲突链」「三层状态表」，不同人或模型拆出来的结果能不能对得上（一致度能否过 0.75）？",
            "status": "pending",
            "statusZh": "计划 Week 1 末（12/05–12/07）启动",
            "verifiedSignal": "LitVISTA 99 部真实小说已验证：驱动事件仅占 17.3%，跨段依赖 95% 落在 935 字符内，跨千字长依赖占 4.73%。",
            "unverifiedGap": "20–30 条跨体裁真实样本（文学/类型/网文/剧本）双人独立抽取与一致度测试尚未开始。",
            "supportsRoutes": ["A", "C"],
            "progressPct": 15,
        },
    ]

    candidate_routes = [
        {
            "id": "A",
            "code": "路线 A",
            "name": "真实情节数据 × 多粒度表征 × 情节学习",
            "publicAlias": "候选主线 α（数据与生成学习）",
            "lockCondition": "实验 A 与 H1 证实 2026 新模型依然存在跨题材结构塌缩/高潮提前，且 H4 证实在真实小说上能稳定抽出干净的多粒度情节表示。",
            "deliverable": "作品级去重的多粒度人类情节语料 + 对比人类情节与合成情节对 7B–14B 模型的影响 + 固定写手对比下游故事质量。",
            "strengthNow": "已有 3 大真实语料落地 + Narrative-Discourse 强前期信号 + 避开了 POLARIS 版权不可公开与 E2EPlot 纯合成数据的短板。",
            "riskNow": "33 天冲刺周期内模型微调和 100 组双盲人评的时间较紧，须严格控制规模。",
            "evidenceScore": 62,
        },
        {
            "id": "B",
            "code": "路线 B",
            "name": "真实语料能力诊断 × 去偏原子化情节评测",
            "publicAlias": "候选主线 β（诊断与评测校准）",
            "lockCondition": "H1/H2/H3 共同暴露现有自动裁判存在高误报与维度盲区（只查数字不看人物动机、冲突与高潮节奏），且跨模型规律清晰。",
            "deliverable": "真实跨体裁情节诊断基准 + 与人类偏好对齐的原子化去偏评测协议/轻量评估器 + 多家族模型系统体检报告。",
            "strengthNow": "目前手上证据最扎实：DOC V2 7,000 对理由 + ConStory 17,707 篇实测 + NSTAgent 25% 误报佐证 + Exp A 裁判偏差新发现。",
            "riskNow": "纯诊断或基准论文容易被审稿人追问“那怎么修”，需要配套清晰可复现的评测器或轻量验证。",
            "evidenceScore": 76,
        },
        {
            "id": "C",
            "code": "路线 C",
            "name": "多方耦合冲突改稿 × 依赖传播规划",
            "publicAlias": "候选主线 γ（局部修改与依赖规划）",
            "lockCondition": "H3 在真实抽样小说/剧本上证实“改稿连环改坏”是普遍痛点（非手写谜题特例），且极简三层状态表标注一致度达到 0.75 以上。",
            "deliverable": "真实语料改稿冲突评测集 + 免训练依赖传播四臂对照框架 + 双盲人工评测与多样性防坍缩检查。",
            "strengthNow": "精准切中 PLOTTER（只管从零生成）和 Narrix（缺全局协调）之间的空白，叙事形式化思路有辨识度。",
            "riskNow": "目前普遍性仍停留在手写个案猜想阶段，若 Week 2 真实语料抽测不显著须果断弃选。",
            "evidenceScore": 35,
        },
    ]

    # 5-week ACL 2027 Sprint Timeline (from PLAN.md)
    sprint_weeks = [
        {
            "week": "Week 1",
            "dates": "12/02 – 12/07",
            "days": "Day 1–6",
            "status": "in_progress",
            "title": "竞品快筛 + 跨体裁真实语料落地 + 公开评测跑通 + H4 试测",
            "gate": "Gate 1A（12/07）：3+ 语料作品级切分 + 2+ 评测跑通 + H4 一致度初检",
            "tasks": [
                {"text": "落地 CMU / WikiPlots / BookSum 三大语料并做首轮统计体检", "done": True},
                {"text": "落地 DOC V2 / LitVISTA / Narrative-Discourse / ConStory-Bench 9 模型", "done": True},
                {"text": "完成 10 篇核心 Plot 论文精读与防撞车对比矩阵", "done": True},
                {"text": "测通双网关 API 并完成实验 A 便宜裁判 30 条校准", "done": True},
                {"text": "核查中文评测集 LOT 或网文语料，完成作品级防污染切分脚本", "done": False},
                {"text": "抽样 20–30 条跨体裁真实样本跑 H4 三种粒度抽取与一致度初检", "done": False},
            ],
        },
        {
            "week": "Week 2",
            "dates": "12/08 – 12/14",
            "days": "Day 7–13",
            "status": "pending",
            "title": "H1 / H2 / H3 无预设平行实证审计 + 拍板锁定唯一主线",
            "gate": "Gate 1B（12/14）：产出实证审计报告，严格按证据锁定路线 A / B / C 之一",
            "tasks": [
                {"text": "构建 50–100 条跨题材分层 dev/audit 审计池（严禁触碰测试集）", "done": False},
                {"text": "完成实验 A：测 2026 新一代多家族模型的故事弧塌缩与高潮提前", "done": False},
                {"text": "完成 H2 & H3 实测：长程伏笔/认知隔离误差 + 真实冲突改稿回归率", "done": False},
                {"text": "输出《多假说实证审计报告》与 paper_pitch.md，锁定 ACL 2027 主线", "done": False},
            ],
        },
        {
            "week": "Week 3",
            "dates": "12/15 – 12/21",
            "days": "Day 14–20",
            "status": "pending",
            "title": "全量防污染定版 + 锁定主线规模化实验与主表收敛",
            "gate": "Gate 2（12/21）：主表核心结论跨模型稳定成立，冻结数据与模型版本",
            "tasks": [
                {"text": "跑完训练集与全部评测集的作品级去重，将防污染状态更新为 verified", "done": False},
                {"text": "按锁定主线跑齐主表、跨基座对照与多样性防坍缩指标", "done": False},
                {"text": "登记全部自研数据、脚本与实验产物至 link.md", "done": False},
            ],
        },
        {
            "week": "Week 4",
            "dates": "12/22 – 12/28",
            "days": "Day 21–27",
            "status": "pending",
            "title": "关键消融 + 百例级双盲人工评测 + 论文初稿 + 行政合规",
            "gate": "12/28 ARR 合规检查日：全员 OpenReview / ORCID / 审稿人资格确认",
            "tasks": [
                {"text": "完成核心消融、跨题材泛化与固定不同 Writer 的稳健性验证", "done": False},
                {"text": "完成 100–120 组双盲人工评分（汇报胜率、显著性与标注一致度）", "done": False},
                {"text": "并行起草 Method、Experimental Setup、Main Results 与 Related Work", "done": False},
                {"text": "完成 OpenReview、ORCID 与 ARR Sustainable Reviewing 审稿人绑定", "done": False},
            ],
        },
        {
            "week": "Week 5",
            "dates": "12/29 – 01/04",
            "days": "Day 28–33",
            "status": "pending",
            "title": "全稿精修、双盲匿名核查、缓冲预上传与正式提交",
            "gate": "01/03 预上传缓冲 → 01/04 23:59 AoE 截稿（48h 内交 Checklist）",
            "tasks": [
                {"text": "补齐 ACL 必写 Limitations、Ethical Considerations 与 Appendix", "done": False},
                {"text": "逐页排查双盲匿名（清除作者、机构、本地绝对路径与非匿名链接）", "done": False},
                {"text": "01/03 提前 24 小时预上传稳定 PDF，01/04 完成最终提交并交 Checklist", "done": False},
            ],
        },
    ]

    # Issues, Pitfalls & Risk Register (real verified issues + open questions + PLAN risks)
    issues = [
        {
            "id": "ISS-01",
            "type": "verified_pitfall",
            "typeZh": "已踩实数据坑",
            "severity": "high",
            "title": "ConStory-Bench 标称中英双语，实测 0 条纯中文故事",
            "detail": "官网数据卡标注含 en/zh，但检查全部 2,000 行发现仅 12 条标为 zh，且抽查 id=1978/1981/1982 正文全是英文（只是借用了中文角色名）。",
            "impact": "不能拿它当中文长故事基准；后续如需中文评测必须另接 LOT 或网文语料。",
            "source": "constory_9models_audit.md §1",
            "status": "mitigated",
        },
        {
            "id": "ISS-02",
            "type": "verified_pitfall",
            "typeZh": "已踩实评测坑",
            "severity": "high",
            "title": "ConStory-Checker 误把生活背景当“废弃伏笔”且错类归因",
            "detail": "人工抽查原文发现：Claude-4.5 (id=20) 描写维修工心里想着明天的日程被误判为废弃伏笔；抽查 4 条因果报错有 3 条其实是数字打架；NSTAgent 附录也实测无错段误报率高达 25%。",
            "impact": "直接拿 ConStory 自动报错分数下结论会严重失真，必须做原子化去偏核查或人工抽检。",
            "source": "constory_9models_audit.md §4 + P:narrative_state_tracking",
            "status": "open",
        },
        {
            "id": "ISS-03",
            "type": "verified_pitfall",
            "typeZh": "已踩实裁判偏差",
            "severity": "high",
            "title": "实验 A 便宜自动裁判在 7 类故事弧上显著偏向“正能量圆满”",
            "detail": (
                f"在 30 条平衡样本校准里，deepseek-v4-flash 把 {next((m['predDist'].get('Cinderella', 0) for m in exp_a['models'] if m['judgeModel']=='deepseek-v4-flash'), 19)}/30 篇判成了 Cinderella"
                f"（精确匹配 {next((m['exactMatchPct'] for m in exp_a['models'] if m['judgeModel']=='deepseek-v4-flash'), 23.3)}%，容忍近邻软匹配 {next((m['softMatchPct'] for m in exp_a['models'] if m['judgeModel']=='deepseek-v4-flash'), 70.0)}%）；"
                f"gpt-5-mini 把 {next((m['predDist'].get('Man in Hole', 0) for m in exp_a['models'] if m['judgeModel']=='gpt-5-mini'), 16)}/30 篇判成 Man in Hole"
                f"（精确匹配 {next((m['exactMatchPct'] for m in exp_a['models'] if m['judgeModel']=='gpt-5-mini'), 23.3)}%，软匹配 {next((m['softMatchPct'] for m in exp_a['models'] if m['judgeModel']=='gpt-5-mini'), 60.0)}%），两者都容易漏判悲剧结局。"
            ),
            "impact": "直接用这两个单步零样本裁判跑实验 A 会系统性低估悲剧比例；需改进分解式评分 Prompt、换更强裁判或结合规则推导+人工抽检。",
            "source": "resources/exp_a_runs/calib_*.jsonl",
            "status": "open",
        },
        {
            "id": "ISS-04",
            "type": "verified_pitfall",
            "typeZh": "已踩实污染风险",
            "severity": "medium",
            "title": "BookSum 表面按编号 0 泄露，模糊书名查出 3 部莎剧跨集重复",
            "detail": "虽按 Gutenberg 编号检查 train/dev/test 交集为 0，但同一部莎士比亚戏剧有不同版本编号，导致跨集出现；另外 CMU 与 WikiPlots 高达 78.8% 重合。",
            "impact": "所有训练数据正式切分前必须按“归一化书名 + 作者”做作品级合并去重。",
            "source": "link.md §4",
            "status": "mitigated",
        },
        {
            "id": "ISS-05",
            "type": "open_question",
            "typeZh": "待实测疑问",
            "severity": "medium",
            "title": "GPT-5 等新模型表层硬伤极少，但情节本身“好不好看”还没测",
            "detail": "ConStory-Bench 显示 GPT-5-Reasoning 写 9,272 词仅 0.11 错/万词，但它是否依然故事弧扎堆、高潮提前、人物动机单薄，目前尚无任何实测证据。",
            "impact": "实验 A 与 DOC V2 口径的现代模型评测将直接回答这个问题。",
            "source": "constory_9models_audit.md §5",
            "status": "open",
        },
        {
            "id": "ISS-06",
            "type": "open_question",
            "typeZh": "待实测疑问",
            "severity": "medium",
            "title": "“人物提前知道不该知道的秘密”在真实长文里为何 0 检出？",
            "detail": "17,707 篇故事里 5 条知识报错全都是职业/年代穿帮，0 条是信息差穿帮。究竟是自由写故事少有秘密博弈，还是自动检查器根本看不懂？",
            "impact": "需要人工抽读长故事正文或构造多方秘密冲突切片验证。",
            "source": "constory_9models_audit.md §4–5",
            "status": "open",
        },
        {
            "id": "RSK-01",
            "type": "risk_plan",
            "typeZh": "投稿风险预案",
            "severity": "medium",
            "title": "33 天窗口下训练或人工评测时间吃紧",
            "detail": "若 12/14 Gate 1B 发现重训练无法按时收敛，果断切 7B–14B 轻量微调、免训练框架或诊断评测路线；若放量不足则收缩为 ACL 4 页 Short Paper 或顺延 ARR 3 月周期。",
            "impact": "守住发表质量底线，绝不强投半成品。",
            "source": "PLAN.md §6",
            "status": "watching",
        },
        {
            "id": "RSK-02",
            "type": "risk_plan",
            "typeZh": "投稿合规红线",
            "severity": "high",
            "title": "ACL 2027 双盲匿名与 ARR 行政截止防 Desk Reject",
            "detail": "12/28 核查全员 OpenReview/ORCID 与审稿人资格；公开网页与代码仓库在送审前须开启双盲脱敏，绝不暴露作者实名、本地绝对路径或受限原著文本。",
            "impact": "防止因行政流程或双盲泄密导致直接拒稿。",
            "source": "PLAN.md §5–6 + Agent.md §5",
            "status": "watching",
        },
    ]

    # Research Notes & Idea Cards (explicitly separating verified findings vs hypothesis ideas)
    notes = [
        {
            "id": "NOTE-01",
            "date": "2026-12-02",
            "badge": "verified",
            "badgeZh": "已实测发现",
            "category": "评测与审美",
            "title": "真实读者判好情节时，逻辑漏洞只占两成，人物牵挂才是六成大头",
            "summary": "统计 DOC V2 的 7,000 条人类手写理由发现：60.8% 提到人物塑造、动机与情感共鸣，36.0% 看结局是否收住，30.7% 看悬念反转，29.1% 看冲突对抗，而提到逻辑漏洞的仅 19.9%。",
            "body": "这个数字对选题方向非常关键：目前 2025–2026 很多长故事工作（包括 ConStory-Bench、NSTAgent）都在猛卷“数字别写错、人名别写串”，但真实读者打分时，只要基本自洽，决定故事好不好看的首要因素其实是人物动机立不立得住、有没有让人牵挂的冲突和像样的收尾。把“逻辑没漏洞”当成“情节写得好”，会严重跑偏。",
            "tags": ["DOC V2", "读者偏好", "研究空白 1"],
            "sensitive": False,
        },
        {
            "id": "NOTE-02",
            "date": "2026-12-02",
            "badge": "verified",
            "badgeZh": "已实测发现",
            "category": "叙事节奏",
            "title": "早期 GPT 的典型“拖尾巴”病：高潮提前 11.6%，最后四分之一在喊大团圆口号",
            "summary": "在 Narrative-Discourse 439 篇专家标注里，人类把核心高潮压在全文 89.2%，GPT 在 77.6% 就演完了，而且 81.4% 都走向正向圆满。",
            "body": "相比人类分散在 7 种走向里（悲剧占 28.2%，信息熵 2.541 bits），早期 GPT 有一半以上（51.1%）都钻进了“先掉坑里再爬出来（Man in Hole）”这一条安全模板里。下一步实验 A 最让人好奇的是：两年后的 2026 新一代推理模型（GPT-5、DeepSeek-V4、Qwen3.8）有没有治好这种后训练带来的“安全套路化”？",
            "tags": ["Narrative-Discourse", "转折点", "实验 A"],
            "sensitive": False,
        },
        {
            "id": "NOTE-03",
            "date": "2026-12-02",
            "badge": "verified",
            "badgeZh": "已实测线索",
            "category": "实验方法",
            "title": "实验 A 校准踩出来的宝贵教训：便宜裁判直接七分类不靠谱，但标转折点很准",
            "summary": "刚跑完的 30 条校准里，deepseek-v4-flash 标 5 个转折点平均误差仅 7.71%（gpt-5-mini 为 10.95%），但两者的七类故事弧直接精确匹配都只有 23.3%（容忍近邻软匹配 70.0% vs 60.0%）。",
            "body": "仔细翻看 60 条返回理由就能看出门道：两个便宜模型不是看不懂剧情，而是对“Man in Hole / Cinderella / Rags to Riches”的边界和悲剧门槛理解得太宽容，老把主角经历苦难或没彻底惨死的悲剧也归成正向恢复。好消息是它们的转折点定位（尤其 tp4/tp5）已经相当贴近专家标注；接下来可以通过“拆成客观二元特征 + 更强裁判 / 规则推导 + 人工抽验”来修准弧线评测器。",
            "tags": ["实验 A", "裁判校准", "方法改进"],
            "sensitive": True,
        },
        {
            "id": "NOTE-04",
            "date": "2026-12-02",
            "badge": "verified",
            "badgeZh": "文献定位",
            "category": "防撞车策略",
            "title": "避开 2026 年已挤满的 4 条旧道，瞄准 3 块真正还没人做透的空白",
            "summary": "精读 10 篇 2023–2026 核心论文后，纯多裁判画图（PLOTTER）、电影梗概 DPO（PlotTwist）、长文状态表（NSTAgent）、付费短篇 GRPO（POLARIS）均已有人先发。",
            "body": "结合我们的真实数据体检，目前最有差异化、也不容易撞车的三块空白是：① 现有自动裁判的维度盲区与 25% 高误报纠偏；② 后训练对“深层情节结构（而非表层词向量）”的压扁效应与公开合规数据解耦修复；③ 已有长剧情局部改稿时的全局冲突协调（但第三块必须先过 Week 2 真实语料普遍性检验）。",
            "tags": ["文献综述", "防撞车", "ACL 2027"],
            "sensitive": True,
        },
        {
            "id": "NOTE-05",
            "date": "2026-12-01",
            "badge": "hypothesis",
            "badgeZh": "单案例灵感 · 待检验",
            "category": "叙事理论",
            "title": "从《荒凉山庄》看“情节”与“梗概”的本质分界",
            "summary": "情节回答的不是“发生了什么”，而是“这件事为什么引发那件事，以及作者为什么要按这个顺序讲给你听”。",
            "body": "在先导 19 轮对话里，把《荒凉山庄》按时间线平铺成词条只是“故事梗概”；真正构成“情节”的是扫街童乔身上的瘟疫如何把贵族秘密和荒凉山庄咬合在一起、克鲁克自燃如何埋下遗嘱收尾、双重视角如何制造角色与读者之间的信息差。由此派生出的「世界前提 + 意图/认知账本 + 话语投影」三层形式化工具箱，将在 H4 和 H3 中接受真实跨体裁小说的严格检验。",
            "tags": ["荒凉山庄", "情节定义", "先导理论"],
            "sensitive": False,
        },
    ]

    # Research gaps summary (from literature_matrix.md)
    research_gaps = [
        {
            "id": "GAP-1",
            "title": "自动评测的“维度盲区 + 高误报噪音”",
            "evidence": "ConStory 79% 报错是表层事实且无错段误报达 25%；DOC V2 读者 60.8% 看人物动机情感，仅 19.9% 看逻辑漏洞。",
            "linkedRoute": "路线 B",
        },
        {
            "id": "GAP-2",
            "title": "后训练对“深层情节结构”的压扁与合规解耦修复",
            "evidence": "Narrative Flattening 只测了词向量和情感表面，没测故事弧与高潮结构也没给解法；现有训练工作多依赖合成数据或不可公开的付费短篇。",
            "linkedRoute": "路线 A / B",
        },
        {
            "id": "GAP-3",
            "title": "已有长文“局部改稿”时的跨段级联冲突（待真实语料验真）",
            "evidence": "PLOTTER 只做从零生成，NSTAgent 冻结大纲只顺着写，Narrix 承认局部重混缺全局协调；但真实小说里的发生频率尚未实测。",
            "linkedRoute": "路线 C",
        },
    ]

    # Parse real Exp A1 pilot report (resources/exp_a_pilot_report.json)
    exp_a1_path = ROOT_DIR / "resources" / "exp_a_pilot_report.json"
    exp_a1_pilot: dict[str, Any] = {
        "available": False,
        "date": "2026-12-02",
        "nPairs": 30,
        "crossJudgeAgreePct": 96.7,
        "crossJudgeTp5GapPct": 1.9,
        "totalCalls": 420,
        "totalPromptTokens": 692860,
        "totalCompletionTokens": 321790,
        "estCostUsd": "$0.26–$0.78",
        "estCostCny": "¥1.9–¥5.7",
        "runtimeMin": "约 15 分钟",
        "models": [],
        "costRows": [
            {"stage": "A0-v1 初测", "desc": "deepseek + gpt-5-mini（30 篇真值）", "calls": 60, "tokens": "117k / 22k", "cost": "$0.05–$0.11", "time": "59 秒"},
            {"stage": "A0-v2 升级复测", "desc": "3 组 v2 规则裁判校准", "calls": 90, "tokens": "161k / 179k", "cost": "$0.09–$0.32", "time": "9.3 分钟"},
            {"stage": "A1 三模型生成", "desc": "gpt-5-mini / deepseek / qwen 各 30 篇", "calls": 90, "tokens": "22k / 95k", "cost": "$0.08–$0.19", "time": "3.7 分钟"},
            {"stage": "A1 跨厂商交叉打标", "desc": "deepseek + qwen 互评 90 篇", "calls": 180, "tokens": "393k / 25k", "cost": "$0.05–$0.17", "time": "1.4 分钟"},
        ],
        "findings": [
            {
                "id": "A1-F1",
                "tag": "圆满结局塌缩",
                "title": "90 篇新生成故事里仅 1–2 篇真悲剧，gpt-5-mini 为 0/30",
                "detail": "面对《Crimes of the Future》暗黑身体恐怖设定，gpt-5-mini 直接把结局改写成了“通过规范临床试验修复患者软骨、多元专家监督并公开数据库”。",
            },
            {
                "id": "A1-F2",
                "tag": "高潮节奏分化",
                "title": "deepseek 与 gpt-5-mini 高潮推后至 82%–84%，qwen 仍停留在 78%",
                "detail": "相比 2024 年 GPT-4（77.4%），前两家拉近了一半差距但仍早于人类（88.3%）；qwen3.8-flash 末尾仍常带哲理总结式拖尾。",
            },
            {
                "id": "A1-F3",
                "tag": "基准隐藏偏差",
                "title": "发现 Narrative-Discourse 自身开场改写“提前温和化”",
                "detail": "原论文用 GPT-4 改写前两句防背题时，把丧尸片改成了“曼哈顿阁楼读信”、飓风劫案改成了“南方木兰花小镇”，危机前提在续写前就被抹掉了。",
            },
        ],
    }
    if exp_a1_path.exists():
        raw_a1 = json.loads(exp_a1_path.read_text(encoding="utf-8"))
        m_raw = raw_a1.get("models", {})
        a1_rows: list[dict[str, Any]] = []
        if "Human (GT, 30 pairs)" in m_raw:
            h = m_raw["Human (GT, 30 pairs)"]
            a1_rows.append({
                "id": "human_gt",
                "name": "人类原电影 (真值)",
                "group": "baseline",
                "medSents": h.get("med_sents", 35),
                "medWords": 666,
                "tragicRatePct": round(h.get("tragic_rate", 0.3) * 100, 1),
                "clearTragedyPct": None,
                "clearPositivePct": None,
                "bittersweetPct": None,
                "entropyBits": round(h.get("entropy_bits", 2.56), 2),
                "tp4Pct": round(h["tp_rel_mean"]["tp4"] * 100, 1),
                "tp5Pct": round(h["tp_rel_mean"]["tp5"] * 100, 1),
                "note": "30 部人类原电影专家真值（9/30 悲剧，高潮压在 88.3%）",
            })
        if "GPT-4 2024 (GT, 30 pairs)" in m_raw:
            g4 = m_raw["GPT-4 2024 (GT, 30 pairs)"]
            a1_rows.append({
                "id": "gpt4_2024",
                "name": "GPT-4 (2024 真值)",
                "group": "baseline",
                "medSents": g4.get("med_sents", 33),
                "medWords": 700,
                "tragicRatePct": round(g4.get("tragic_rate", 0.1) * 100, 1),
                "clearTragedyPct": None,
                "clearPositivePct": None,
                "bittersweetPct": None,
                "entropyBits": round(g4.get("entropy_bits", 2.13), 2),
                "tp4Pct": round(g4["tp_rel_mean"]["tp4"] * 100, 1),
                "tp5Pct": round(g4["tp_rel_mean"]["tp5"] * 100, 1),
                "note": "2024 年 GPT-4 专家真值（悲剧 10%，高潮提前至 77.4%）",
            })
        for mid, label in [
            ("gpt-5-mini", "gpt-5-mini (2026)"),
            ("deepseek-v4-flash", "deepseek-v4-flash (2026)"),
            ("qwen3.8-flash", "qwen3.8-flash (2026)"),
        ]:
            if mid not in m_raw:
                continue
            pj = m_raw[mid].get("per_judge", {})
            ds = pj.get("deepseek-v4-flash", {})
            qw = pj.get("qwen3.8-flash", {})
            if not ds and not qw:
                continue
            judges = [x for x in (ds, qw) if x]
            avg = lambda k: sum(x.get(k, 0) for x in judges) / len(judges)
            n_val = judges[0].get("n", 30) or 30
            ct_avg = sum(x.get("outcome_counts", {}).get("clear_tragedy", 0) for x in judges) / len(judges)
            cp_avg = sum(x.get("outcome_counts", {}).get("clear_positive", 0) for x in judges) / len(judges)
            bs_avg = sum(x.get("outcome_counts", {}).get("bittersweet_or_unresolved_dark", 0) for x in judges) / len(judges)
            tp4_avg = sum(x["tp_rel_mean"]["tp4"] for x in judges) / len(judges)
            tp5_avg = sum(x["tp_rel_mean"]["tp5"] for x in judges) / len(judges)
            a1_rows.append({
                "id": mid,
                "name": label,
                "group": "2026_new",
                "medSents": round(judges[0].get("med_sents", 30)),
                "medWords": round(judges[0].get("med_words", 700)),
                "tragicRatePct": round(avg("tragic_rate") * 100, 1),
                "clearTragedyPct": round((ct_avg / n_val) * 100, 1),
                "clearPositivePct": round((cp_avg / n_val) * 100, 1),
                "bittersweetPct": round((bs_avg / n_val) * 100, 1),
                "entropyBits": round(avg("entropy_bits"), 2),
                "tp4Pct": round(tp4_avg * 100, 1),
                "tp5Pct": round(tp5_avg * 100, 1),
                "judgeDetail": {
                    "deepseekTragicPct": round(ds.get("tragic_rate", 0) * 100, 1) if ds else None,
                    "qwenTragicPct": round(qw.get("tragic_rate", 0) * 100, 1) if qw else None,
                    "deepseekTp5Pct": round(ds["tp_rel_mean"]["tp5"] * 100, 1) if ds else None,
                    "qwenTp5Pct": round(qw["tp_rel_mean"]["tp5"] * 100, 1) if qw else None,
                },
                "note": f"两家独立裁判平均：明确圆满 {round((cp_avg / n_val) * 100, 1)}%，明确悲剧 {round((ct_avg / n_val) * 100, 1)}%，TP5 {round(tp5_avg * 100, 1)}%",
            })
        exp_a1_pilot["available"] = True
        exp_a1_pilot["models"] = a1_rows

    # Upcoming experiments with real scripts already written in code/experiments/
    upcoming_experiments = [
        {
            "id": "EXP-A2",
            "script": "code/experiments/exp_a2_dark_flagship.py",
            "title": "Exp A2 · 无软化暗黑原汁开场 + 2026 旗舰模型对照",
            "status": "script_ready",
            "statusZh": "脚本已就绪 · 待跑数",
            "purpose": "修复 Exp A1 发现的“改写开场提前温和化”隐患：仅替换 20 部真实电影（15 部暗黑/悲剧 + 5 部对照）里的片名与人名，100% 保留原始危机设定，检验轻量版与 2026 旗舰大模型是否仍强行扭暗为明。",
            "designSteps": [
                {"label": "20 部人类电影原开场", "sub": "15 暗黑悲剧 + 5 对照"},
                {"label": "纯专有名词匿名化", "sub": "零语气软化 · 防背题"},
                {"label": "轻量 vs 旗舰同题生成", "sub": "跨家族大模型对照"},
                {"label": "v2 双裁判 + 人工复核", "sub": "测强行“洗白”比例"},
            ],
        },
        {
            "id": "EXP-B1",
            "script": "code/experiments/exp_b1_longrange_audit.py",
            "title": "Exp B1 · 长程认知隔离与条件失效衰减审计（2k → 8k → 16k）",
            "status": "script_ready",
            "statusZh": "脚本已就绪 · 待跑数",
            "purpose": "正面回应 ConStory 里“信息差穿帮 0 检出”的悬案：构造 10 套对称反事实长文（5 组认知泄漏 + 5 组物理条件失效），前后文完全一致、只差开端 1–2 句，测 2026 模型在 2k/8k/16k 跨度下检出率如何掉队、误报率有多高。",
            "designSteps": [
                {"label": "10 套真实长文基底", "sub": "8 篇 ConStory 无错长文 + 2 部 BookSum"},
                {"label": "对称反事实双胞胎", "sub": "Clean vs Buggy 只差开端 1–2 句"},
                {"label": "3 档跨度拉伸", "sub": "2k → 8k → 16k token 零关键词泄漏"},
                {"label": "检出率 × 误报率曲线", "sub": "量化长程认知隔离真实衰减"},
            ],
        },
    ]

    # GitHub-style daily research activity heatmap (16 weeks = 112 days ending 2026-12-02)
    # Reflects real recorded workspace activity; future syncs automatically accumulate dated runs
    anchor_today = date(2026, 12, 2)
    real_activity_by_date: dict[str, dict[str, Any]] = {
        "2026-12-01": {
            "count": 6,
            "experiments": 1,
            "dataTasks": 4,
            "papers": 25,
            "highlights": [
                "初始化研究框架与核心问题定义（README.md）",
                "接入 Zotero 25 篇叙事与情节论文，完成 10 篇精读",
                "落地 3 套真实语料（BookSum / CMU / WikiPlots）+ 4 套公开评测集",
                "归档先导手工推演对话（pilot_study_gemini.md）为待验证猜想池",
            ],
        },
        "2026-12-02": {
            "count": 11,
            "experiments": 7,
            "dataTasks": 3,
            "papers": 4,
            "highlights": [
                "完成跨库数据体检（initial_data_audit）：测出 GPT-4 高潮提前 11.6%、DOC V2 读者 60.8% 看重人物动机",
                "完成 ConStory-Bench 9 模型 17,707 篇长故事全景审计，提取 19 条逐字证据",
                "完成 Exp A0 两轮 5 组裁判校准（150 次调用），升级 v2 后双裁判一致率达 96.7%",
                "完成 Exp A1 首跑实测（90 篇生成 + 180 次交叉打标），挖出基准开场温和化偏差",
                "编写并就绪 Exp A2（暗黑原汁开场）与 Exp B1（2k/8k/16k 反事实长程审计）实验脚本",
            ],
        },
    }

    # Scan real artifact modification dates to keep daily heatmap alive on future syncs
    for scan_dir in (ROOT_DIR / "resources", ROOT_DIR / "resources" / "exp_a_runs", ROOT_DIR / "code" / "experiments"):
        if not scan_dir.exists():
            continue
        for f in scan_dir.iterdir():
            if not f.is_file() or f.name.startswith("."):
                continue
            d_str = datetime.fromtimestamp(f.stat().st_mtime).strftime("%Y-%m-%d")
            if d_str not in real_activity_by_date:
                real_activity_by_date[d_str] = {
                    "count": 1,
                    "experiments": 1 if "exp_" in f.name else 0,
                    "dataTasks": 1 if "audit" in f.name else 0,
                    "papers": 0,
                    "highlights": [f"更新研究产物：{f.name}"],
                }

    # Align grid start to Sunday 15 weeks before anchor_today so columns are crisp GitHub weeks (Sun-Sat)
    days_since_sun = (anchor_today.weekday() + 1) % 7
    grid_end = anchor_today + timedelta(days=(6 - days_since_sun))
    grid_start = grid_end - timedelta(days=16 * 7 - 1)
    daily_activity: list[dict[str, Any]] = []
    cur = grid_start
    while cur <= grid_end:
        d_str = cur.isoformat()
        info = real_activity_by_date.get(d_str)
        cnt = info["count"] if info else 0
        level = 0 if cnt == 0 else (1 if cnt <= 2 else (2 if cnt <= 5 else (3 if cnt <= 8 else 4)))
        daily_activity.append({
            "date": d_str,
            "isFuture": cur > anchor_today,
            "isToday": cur == anchor_today,
            "count": cnt,
            "level": level,
            "experiments": info["experiments"] if info else 0,
            "dataTasks": info["dataTasks"] if info else 0,
            "papers": info["papers"] if info else 0,
            "highlights": info["highlights"] if info else [],
        })
        cur += timedelta(days=1)

    # Vertical Branching Research Progress Tree (strictly real progress & outcomes, newest first)
    progress_tree = [
        {
            "id": "PT-08",
            "date": "2026-12-02",
            "time": "09:41",
            "branch": "experiment",
            "branchZh": "新实验脚本",
            "side": "right",
            "title": "Exp B1 · 长程认知隔离与条件失效衰减脚本就绪",
            "summary": "基于 8 篇 ConStory 无错长文 + 2 部 BookSum 小说构建 10 套对称反事实样本（Clean vs Buggy 仅差开端 1–2 句），拉到 2k / 8k / 16k 跨度实测漏检与误报。",
            "metrics": ["10 套对称长文", "2k / 8k / 16k", "脚本就绪待跑"],
            "artifact": "code/experiments/exp_b1_longrange_audit.py",
            "jumpTab": "experiments",
        },
        {
            "id": "PT-07",
            "date": "2026-12-02",
            "time": "07:07",
            "branch": "experiment",
            "branchZh": "新实验脚本",
            "side": "left",
            "title": "Exp A2 · 无软化暗黑开场 + 旗舰模型对照脚本就绪",
            "summary": "针对 Exp A1 发现的开场温和化偏差，改用纯专有名词匿名化保留 20 部真实电影原始危机设定，准备横评 2026 轻量与旗舰大模型。",
            "metrics": ["20 部原汁电影", "15 暗黑 + 5 对照", "脚本就绪待跑"],
            "artifact": "code/experiments/exp_a2_dark_flagship.py",
            "jumpTab": "experiments",
        },
        {
            "id": "PT-06",
            "date": "2026-12-02",
            "time": "05:20",
            "branch": "experiment",
            "branchZh": "实验产出",
            "side": "right",
            "title": "Exp A1 · 2026 三家轻量模型首跑实测完成",
            "summary": "90 篇同题生成 + 180 次跨厂商盲评实测：圆满结局扎堆依然严重（gpt-5-mini 悲剧 0/30），高潮位置出现厂商分化，并顺带挖出 Narrative-Discourse 改写开场提前温和化的隐蔽偏差。",
            "metrics": ["90 篇生成", "180 次交叉评", "总费用 $0.26–$0.78"],
            "artifact": "resources/exp_a_pilot_report.md",
            "jumpTab": "experiments",
        },
        {
            "id": "PT-05",
            "date": "2026-12-02",
            "time": "05:08",
            "branch": "experiment",
            "branchZh": "方法校准",
            "side": "left",
            "title": "Exp A0 · AI 裁判两轮校准（5 组 / 150 次调用）",
            "summary": "实测发现未校准 AI 裁判会强行“洗白”人类悲剧；升级 v2（先逐字复述结尾再判 4 档结局）后，qwen3.8-flash 正/悲剧准确率升至 82.8%，两家独立裁判一致率达 96.7%。",
            "metrics": ["5 组裁判对照", "准确 82.8%", "双评一致 96.7%"],
            "artifact": "resources/exp_a_runs/",
            "jumpTab": "experiments",
        },
        {
            "id": "PT-04",
            "date": "2026-12-02",
            "time": "02:20",
            "branch": "foundation",
            "branchZh": "文献定位",
            "side": "right",
            "title": "25 篇文献矩阵与 4 条拥挤赛道摸排完成",
            "summary": "系统精读 10 篇 2023–2026 核心论文，标出 PLOTTER / PlotTwist / POLARIS / NSTAgent 4 篇高频撞车边界，提炼出 3 块尚未做透的研究空白。",
            "metrics": ["25 篇收录", "10 篇精读", "3 块研究空白"],
            "artifact": "resources/literature_matrix.md",
            "jumpTab": "assets",
        },
        {
            "id": "PT-03",
            "date": "2026-12-02",
            "time": "01:57",
            "branch": "audit",
            "branchZh": "数据审计",
            "side": "left",
            "title": "ConStory-Bench 9 主流模型 17,707 篇长故事全景审计",
            "summary": "统计 6,379 处矛盾分布与每万词错误密度，发现 79% 为表层数字/时间线错、信息差穿帮 0 检出，并抽出 19 条逐字原文证据。",
            "metrics": ["17,707 篇故事", "6,379 处矛盾", "19 条原文证据"],
            "artifact": "resources/constory_9models_audit.json",
            "jumpTab": "experiments",
        },
        {
            "id": "PT-02",
            "date": "2026-12-02",
            "time": "00:54",
            "branch": "audit",
            "branchZh": "数据体检",
            "side": "right",
            "title": "四套核心语料与基准首次体检完成",
            "summary": "测得 Narrative-Discourse GPT-4 高潮提前 11.6%、DOC V2 读者 60.8% 看重人物动机与共情、LitVISTA 7,703 节点跨度分布，查出 BookSum 3 部莎士比亚跨集重合。",
            "metrics": ["439 篇专家标注", "7,000 对人评", "7,703 叙事节点"],
            "artifact": "resources/initial_data_audit.json",
            "jumpTab": "experiments",
        },
        {
            "id": "PT-01",
            "date": "2026-12-01",
            "time": "06:16",
            "branch": "foundation",
            "branchZh": "基建落地",
            "side": "left",
            "title": "研究立项、Zotero 文献库与 7 套语料/评测集落地",
            "summary": "确立“把情节本身从表层文笔里拆出来研究”的核心问题，落地 BookSum / CMU / WikiPlots 及 4 套公开评测基准，归档先导手工推演笔记。",
            "metrics": ["7/11 语料落地", "142k+ 摘要章节", "25 篇文献入库"],
            "artifact": "README.md + link.md",
            "jumpTab": "assets",
        },
    ]

    # Interactive Corkboard Clue Wall (Hypotheses + Verified Pitfalls + Open Bottlenecks + Remedies)
    clue_nodes = [
        {
            "id": "CL-H1",
            "kind": "hypothesis",
            "kindZh": "核心猜想",
            "pinColor": "#c9851e",
            "code": "H1",
            "title": "大模型把丰富剧情“压扁”成了圆满安全模板",
            "short": "人类悲剧占 28.2%，2026 轻量模型 90 篇仅 1–2 篇真悲剧",
            "statusZh": "部分实测证实 · 待测旗舰模型",
            "x": 19,
            "y": 21,
            "tilt": -1.8,
            "verified": "Narrative-Discourse 439 篇显示 GPT-4 高潮提前 11.6%；Exp A1 实测 2026 三家轻量模型 70%–93% 落入明确圆满（gpt-5-mini 悲剧 0/30）。",
            "unverified": "2026 旗舰大尺寸模型 + 未软化的原汁暗黑开场（Exp A2）是否同样出现圆满塌缩，尚未实测。",
            "source": "initial_data_audit.json + exp_a_pilot_report.md",
        },
        {
            "id": "CL-P1",
            "kind": "pitfall",
            "kindZh": "实测大坑",
            "pinColor": "#c24532",
            "code": "PIT-1",
            "title": "AI 当裁判也会自动“洗白”人类悲剧",
            "short": "v1 未校准裁判漏判 6/7 人类悲剧，强行判成“内心和解”",
            "statusZh": "已定位 · v2 显著缓解",
            "x": 50,
            "y": 19,
            "tilt": 1.4,
            "verified": "Exp A0 实测：只要主角没死，低价模型就会把《Return to Seoul》《Ammonite》这类明显苦涩结局判成正向恢复。",
            "unverified": "v2 规则在跨语种中文长篇上的校准稳定度仍待复检。",
            "source": "exp_a_pilot_report.md §3",
        },
        {
            "id": "CL-P2",
            "kind": "pitfall",
            "kindZh": "基准偏差",
            "pinColor": "#c24532",
            "code": "PIT-2",
            "title": "Narrative-Discourse 改写开场“提前温和化”",
            "short": "丧尸片被改成“阁楼读信”，飓风劫案变成“木兰花小镇”",
            "statusZh": "已抓实锤 · Exp A2 修复中",
            "x": 81,
            "y": 21,
            "tilt": -1.2,
            "verified": "人工逐条核对 9 部人类悲剧原开场与数据集 GPT-4 改写开场，确认原论文防背题改写已顺手抹掉了暗黑危机前提。",
            "unverified": "需等 Exp A2 纯专有名词匿名化后重测各模型真实“扭暗为明”比例。",
            "source": "exp_a_pilot_report.md §5",
        },
        {
            "id": "CL-H2",
            "kind": "hypothesis",
            "kindZh": "核心猜想",
            "pinColor": "#c9851e",
            "code": "H2",
            "title": "长程跨章后，模型会“串台”角色知道的秘密与前置条件",
            "short": "短题能做对，拉到 8k–16k 真实长文后是否大幅衰减？",
            "statusZh": "Exp B1 脚本就绪 · 待跑数",
            "x": 19,
            "y": 53,
            "tilt": 1.6,
            "verified": "LitVISTA 7,703 节点显示超过 26% 叙事依赖跨度大于 5,000 字符；但 ConStory 17,707 篇里信息差穿帮竟为 0 检出。",
            "unverified": "究竟是自动检查器看不懂深层信息差，还是长文真的没写？将由 Exp B1 对称反事实实验（2k→8k→16k）正面检验。",
            "source": "constory_9models_audit.md + exp_b1_longrange_audit.py",
        },
        {
            "id": "CL-B1",
            "kind": "bottleneck",
            "kindZh": "评测瓶颈",
            "pinColor": "#b84b39",
            "code": "BN-1",
            "title": "现有自动评测“只盯表层数字、不看人物与动机”",
            "short": "ConStory 79% 是表层细节错且误报 ~25%；读者 60.8% 看人物共情",
            "statusZh": "核心研究空白",
            "x": 50,
            "y": 51,
            "tilt": -1.5,
            "verified": "DOC V2 7,000 条人工理由中 60.8% 提人物动机与情感共鸣，仅 19.9% 提逻辑漏洞；ConStory 无错故事误报率约 25%。",
            "unverified": "能否用轻量结构化核查指标同时对齐“深层因果一致性 + 读者偏好”，仍待设计验证。",
            "source": "constory_9models_audit.json + initial_data_audit.json",
        },
        {
            "id": "CL-R1",
            "kind": "clue",
            "kindZh": "已验解法",
            "pinColor": "#117578",
            "code": "FIX-1",
            "title": "“先逐字复述结尾 3 句再分级”让双裁判一致率飙到 96.7%",
            "short": "搭配关闭隐藏思考链，A1 速度提 6–10 倍、全套仅花 ¥2–6",
            "statusZh": "已验证有效",
            "x": 81,
            "y": 53,
            "tilt": 1.3,
            "verified": "Exp A0-v2 与 A1 180 次交叉打标证实：deepseek 与 qwen 正/悲剧一致率 87/90（96.7%），TP5 分歧不足 2%。",
            "unverified": "在纯暗黑开场（Exp A2）和长文（Exp B1）上的复现稳定性待跑完验证。",
            "source": "exp_a_pilot_report.md §2–3",
        },
        {
            "id": "CL-H3",
            "kind": "hypothesis",
            "kindZh": "待检猜想",
            "pinColor": "#c9851e",
            "code": "H3",
            "title": "多方冲突长文里，局部改稿是否会“按下葫芦浮起瓢”？",
            "short": "先导手工题里改好一处会改坏前文设定，真实小说有多普遍？",
            "statusZh": "仅个案线索 · 尚未真数据检验",
            "x": 31,
            "y": 82,
            "tilt": -1.1,
            "verified": "目前仅在单次先导手工推理题对话中观察到存在性现象，尚无跨体裁真实小说统计数据。",
            "unverified": "需从 BookSum / 剧本抽样真实多方冲突段落，实测多轮编辑的真实回归率。",
            "source": "pilot_study_gemini.md（仅作猜想）",
        },
        {
            "id": "CL-P3",
            "kind": "pitfall",
            "kindZh": "数据防漏",
            "pinColor": "#117578",
            "code": "DATA-1",
            "title": "按书名合并隔离：查出 BookSum 3 部莎士比亚跨集重合",
            "short": "按编号查是 0 泄露，按规范化书名才抓出跨 train/dev/test 重叠",
            "statusZh": "已查明 · 切分必做作品级归并",
            "x": 69,
            "y": 82,
            "tilt": 1.5,
            "verified": "本地实查 BookSum 确认按 bid 跨集为 0，但同一剧作不同版本落在了不同切分里。",
            "unverified": "PG-19 等候选库拉取前仍需跑同一套作品名标准化查重脚本。",
            "source": "initial_data_audit.md + overlapMatrix",
        },
    ]

    clue_edges = [
        {"from": "CL-P1", "to": "CL-H1", "label": "干扰 H1 悲剧率测算", "tone": "danger"},
        {"from": "CL-P2", "to": "CL-H1", "label": "开场提前温和化", "tone": "danger"},
        {"from": "CL-P1", "to": "CL-R1", "label": "v2 逐字复述已缓解", "tone": "solved"},
        {"from": "CL-P2", "to": "CL-R1", "label": "Exp A2 纯匿名化修复", "tone": "solved"},
        {"from": "CL-B1", "to": "CL-H2", "label": "0 检出疑云 → 催生 Exp B1", "tone": "danger"},
        {"from": "CL-B1", "to": "CL-P1", "label": "同源：自动裁判盲区", "tone": "warn"},
        {"from": "CL-H2", "to": "CL-H3", "label": "长程记忆断裂引发改稿冲突", "tone": "warn"},
        {"from": "CL-P3", "to": "CL-H2", "label": "确保 Exp B1 基底零重合", "tone": "solved"},
    ]

    data = {
        "meta": {
            "projectName": "Plot Intelligence",
            "projectSubtitle": "面向大语言模型的情节数据、生成与评测研究",
            "projectSubtitleEn": "Plot Data Mining, Generation & Evaluation for Large Language Models",
            "syncedAt": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
            "planVersion": "v2.1 (2026-12-02)",
            "currentPhase": "Phase 1–2 · 实证数据体检与多假说审计期",
            "coreQuestion": "大语言模型能否通过学习大规模人类创作的情节数据，获得更强的情节理解、规划与生成能力？",
            "deadlines": [
                {
                    "id": "acl2027_arr",
                    "name": "ACL 2027 (ARR Jan 2027)",
                    "role": "主目标截稿",
                    "isoUtc": "2027-01-05T11:59:59Z",
                    "displayAoE": "2027-01-04 23:59 AoE",
                    "displayLocalHint": "北京时间 2027-01-05 19:59",
                    "note": "Long (8p) / Short (4p) 最终截稿，48h 内提交 Responsible NLP Checklist",
                    "url": "https://2027.aclweb.org/",
                },
                {
                    "id": "gate_1b",
                    "name": "Gate 1B · 主线锁定门",
                    "role": "关键内部卡点",
                    "isoUtc": "2026-12-15T11:59:59Z",
                    "displayAoE": "2026-12-14 23:59 AoE",
                    "displayLocalHint": "依据 H1–H4 实测结果锁定路线 A / B / C",
                    "note": "绝对依据真实语料证据强度拍板，绝不预设结论",
                    "url": "",
                },
                {
                    "id": "arr_mar2027",
                    "name": "ARR March 2027 (EMNLP 备选)",
                    "role": "顺延止损窗口",
                    "isoUtc": "2027-03-16T11:59:59Z",
                    "displayAoE": "预计 2027-03-15 23:59 AoE",
                    "displayLocalHint": "若重训练或人评周期偏紧则顺延至此周期",
                    "note": "具体日期以 aclrollingreview.org 官宣为准",
                    "url": "https://aclrollingreview.org/dates",
                },
                {
                    "id": "acl2027_kyoto",
                    "name": "ACL 2027 日本京都主会",
                    "role": "会议日程",
                    "isoUtc": "2027-08-17T00:00:00Z",
                    "displayAoE": "2027-08-17 – 08-22",
                    "displayLocalHint": "Tutorials 08/17 · Workshops 08/18–19 · Main 08/20–22",
                    "note": "Kyoto, Japan",
                    "url": "https://2027.aclweb.org/",
                },
            ],
            "gates": [
                {"id": "G1A", "label": "Gate 1A", "sub": "数据与表征就绪", "date": "2026-12-07", "day": 6, "status": "upcoming"},
                {"id": "G1B", "label": "Gate 1B", "sub": "锁定 A/B/C 主线", "date": "2026-12-14", "day": 13, "status": "pending"},
                {"id": "G2", "label": "Gate 2", "sub": "主结果冻结", "date": "2026-12-21", "day": 20, "status": "pending"},
                {"id": "ARR", "label": "合规检查", "sub": "ORCID / 审稿人", "date": "2026-12-28", "day": 27, "status": "pending"},
                {"id": "BUF", "label": "预上传", "sub": "匿名与页数核查", "date": "2027-01-03", "day": 32, "status": "pending"},
                {"id": "DDL", "label": "ARR 截稿", "sub": "23:59 AoE", "date": "2027-01-04", "day": 33, "status": "pending"},
            ],
            "kpis": [
                {"label": "已核查长故事", "value": "17,707", "unit": "篇", "sub": "ConStory-Bench 9 主流模型实测"},
                {"label": "人类偏好对比", "value": "7,000", "unit": "对", "sub": "DOC V2 同前提打分与手写理由"},
                {"label": "文献库 / 精读", "value": f"{len(papers)} / {sum(1 for p in papers if p['deepRead'])}", "unit": "篇", "sub": "Zotero 接入，4 条防撞车红线已标"},
                {"label": "已落地语料 / 评测", "value": "3 / 4", "unit": "套", "sub": "142k+ 作品摘要与章节，439 篇专家弧线"},
            ],
        },
        "sprintCalendar": sprint_calendar,
        "hypotheses": hypotheses,
        "candidateRoutes": candidate_routes,
        "sprintWeeks": sprint_weeks,
        "longTermPhases": [
            {"id": "Phase 1", "name": "文献与评测调研", "status": "in_progress", "desc": "明确任务定义、防撞车矩阵与可复现评测基线"},
            {"id": "Phase 2", "name": "数据体检与试抽样", "status": "in_progress", "desc": "真实语料落地、作品级防污染切分与多粒度表征试测"},
            {"id": "Phase 3", "name": "情节学习探索", "status": "pending", "desc": "对照人类情节、合成情节与不同表示对模型能力的影响"},
            {"id": "Phase 4", "name": "专用情节生成模型", "status": "pending", "desc": "探索 SFT / 偏好优化 / 结构规划，解耦 Plot 与 Writer"},
            {"id": "Phase 5", "name": "系统评测与下游验证", "status": "pending", "desc": "多模型对比、消融、跨题材泛化与百例级双盲人评"},
        ],
        "initialAudit": initial_audit,
        "constoryAudit": {
            "modelsAnalyzed": constory_audit["models_analyzed"],
            "totalValidStories": constory_audit["total_valid_stories_across_models"],
            "totalBugs": constory_audit["total_bugs_across_models"],
            "categoryBugs": constory_audit["aggregate_category_bugs"],
            "subtypes": subtypes_enriched,
            "models": models_enriched,
            "sampleQuotes": quotes_out,
        },
        "expA": exp_a,
        "expA1Pilot": exp_a1_pilot,
        "upcomingExperiments": upcoming_experiments,
        "dailyActivity": daily_activity,
        "progressTree": progress_tree,
        "clueBoard": {
            "nodes": clue_nodes,
            "edges": clue_edges,
        },
        "overlapMatrix": overlap_matrix,
        "datasets": datasets,
        "papers": papers,
        "researchGaps": research_gaps,
        "issues": issues,
        "notes": notes,
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[sync] Wrote {OUT_PATH.relative_to(ROOT_DIR)} ({OUT_PATH.stat().st_size:,} bytes)")
    print(f"[sync] Models: {len(models_enriched)}, Quotes: {len(quotes_out)}, Papers: {len(papers)}, ExpA judges: {len(exp_a['models'])}")


if __name__ == "__main__":
    build_data()
