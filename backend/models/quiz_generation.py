from transformers import pipeline
from typing import List, Dict
from sentence_transformers import SentenceTransformer, util
import re
import random

qg_pipeline = pipeline("text2text-generation", model="valhalla/t5-base-qg-hl")
embedding_model = SentenceTransformer("all-MiniLM-L6-v2")

def extract_keywords(text: str) -> List[str]:
    candidates = re.findall(r"\b(?:[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\b", text)
    return list(set(candidates))[:5]

def get_distractors(correct_answer: str, summary: str, n: int = 3) -> List[str]:
    phrases = list(set(re.findall(r"\b(?:[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\b", summary)))
    phrases = [p for p in phrases if p != correct_answer]

    if not phrases:
        return [f"Incorrect {i+1}" for i in range(n)]

    try:
        correct_emb = embedding_model.encode(correct_answer, convert_to_tensor=True)
        phrase_embs = embedding_model.encode(phrases, convert_to_tensor=True)
        sims = util.pytorch_cos_sim(correct_emb, phrase_embs)[0]
        ranked = sorted(zip(phrases, sims), key=lambda x: x[1])  # sort by least similar
        distractors = [r[0] for r in ranked[:n]]
        return distractors
    except:
        return [f"Incorrect {i+1}" for i in range(n)]

def generate_questions_from_summary(summary: str, num_questions: int = 5) -> List[Dict]:
    sentences = summary.split(". ")
    questions = []

    for sent in sentences:
        sent = sent.strip()
        if not sent or len(sent.split()) < 5 or len(questions) >= num_questions:
            continue

        keywords = extract_keywords(sent)

        for kw in keywords:
            if kw not in sent:
                continue

            highlighted = sent.replace(kw, f"<hl> {kw} <hl>")
            prompt = f"generate question: {highlighted} </s>"

            try:
                output = qg_pipeline(prompt, max_length=64, num_return_sequences=1)
                question_text = output[0]['generated_text']
                distractors = get_distractors(kw, summary)

                all_options = [kw] + distractors
                random.shuffle(all_options)

                correct_index = all_options.index(kw)
                correct_letter = chr(65 + correct_index)  # A, B, C, D

                questions.append({
                    "question": question_text,
                    "options": [str(opt) for opt in all_options],
                    "correct": correct_letter
                })
                break
            except Exception as e:
                print(f"[Error generating question for: {kw}] {e}")

    return questions
