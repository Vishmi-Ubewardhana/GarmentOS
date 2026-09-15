import os
import re
from pathlib import Path
from typing import List, Dict, Any, Optional
import chromadb
from chromadb.config import Settings
from app.config import CHROMA_PERSIST_DIR

KB_DIR = Path(__file__).resolve().parent.parent / "knowledge_base"
COLLECTION_NAME = "garmentos_knowledge_base"

# Ensure persistence directory exists
os.makedirs(CHROMA_PERSIST_DIR, exist_ok=True)

# Initialize Persistent Chroma Client
client = chromadb.PersistentClient(path=CHROMA_PERSIST_DIR)


def get_or_create_collection():
    return client.get_or_create_collection(
        name=COLLECTION_NAME,
        metadata={"description": "GarmentOS HR Policies, SOPs, and Factory Guidelines"}
    )


def chunk_markdown_file(file_path: Path) -> List[Dict[str, Any]]:
    """
    Parses a markdown document into logical chunks divided by section headers.
    Preserves document title and header hierarchy for high semantic relevance.
    """
    with open(file_path, "r", encoding="utf-8") as f:
        content = f.read()

    filename = file_path.name
    category = "general"
    if "leave" in filename:
        category = "leave_policy"
    elif "attendance" in filename or "overtime" in filename:
        category = "attendance_overtime"
    elif "safety" in filename or "machinery" in filename:
        category = "safety_machinery"
    elif "quality" in filename:
        category = "quality_assurance"
    elif "conduct" in filename or "grievance" in filename:
        category = "code_of_conduct"
    elif "payroll" in filename or "epf" in filename:
        category = "payroll_statutory"

    # Extract document title (first # Header)
    doc_title_match = re.search(r"^#\s+(.+)$", content, re.MULTILINE)
    doc_title = doc_title_match.group(1).strip() if doc_title_match else filename

    # Split by major sections (## or ###)
    sections = re.split(r"(?=\n##\s+)", content)
    chunks = []

    for idx, section in enumerate(sections):
        section_clean = section.strip()
        if not section_clean or len(section_clean) < 40:
            continue

        # Extract section header if present
        section_header_match = re.search(r"^##\s+(.+)$", section_clean, re.MULTILINE)
        section_title = section_header_match.group(1).strip() if section_header_match else f"Section {idx}"

        # If section is very long (> 1500 chars), further split by subsections (###)
        if len(section_clean) > 1500:
            subsections = re.split(r"(?=\n###\s+)", section_clean)
            for sub_idx, sub in enumerate(subsections):
                sub_clean = sub.strip()
                if not sub_clean or len(sub_clean) < 30:
                    continue
                sub_header_match = re.search(r"^###\s+(.+)$", sub_clean, re.MULTILINE)
                sub_title = sub_header_match.group(1).strip() if sub_header_match else f"Part {sub_idx}"

                chunks.append({
                    "id": f"{filename}_{idx}_{sub_idx}",
                    "text": f"Document: {doc_title}\nSection: {section_title} > {sub_title}\n\n{sub_clean}",
                    "metadata": {
                        "source": filename,
                        "doc_title": doc_title,
                        "section": f"{section_title} > {sub_title}",
                        "category": category,
                    }
                })
        else:
            chunks.append({
                "id": f"{filename}_{idx}",
                "text": f"Document: {doc_title}\nSection: {section_title}\n\n{section_clean}",
                "metadata": {
                    "source": filename,
                    "doc_title": doc_title,
                    "section": section_title,
                    "category": category,
                }
            })

    return chunks


def index_knowledge_base(force: bool = False) -> int:
    """
    Indexes all Markdown files in the knowledge_base directory into ChromaDB.
    """
    collection = get_or_create_collection()
    count = collection.count()

    if count > 0 and not force:
        return count

    if not KB_DIR.exists():
        return 0

    all_chunks: List[Dict[str, Any]] = []
    for md_file in sorted(KB_DIR.glob("*.md")):
        file_chunks = chunk_markdown_file(md_file)
        all_chunks.extend(file_chunks)

    if not all_chunks:
        return 0

    # If force re-indexing, delete existing items
    if count > 0 and force:
        existing_ids = collection.get()["ids"]
        if existing_ids:
            collection.delete(ids=existing_ids)

    # Add in batches
    batch_size = 50
    for i in range(0, len(all_chunks), batch_size):
        batch = all_chunks[i:i + batch_size]
        collection.add(
            ids=[item["id"] for item in batch],
            documents=[item["text"] for item in batch],
            metadatas=[item["metadata"] for item in batch]
        )

    return collection.count()


def search_hr_policy(query: str, n_results: int = 4) -> Dict[str, Any]:
    """
    Performs semantic vector search across the embedded HR policies and SOPs.
    Returns matched excerpts, confidence distances, and a formatted answer context.
    """
    collection = get_or_create_collection()

    # If collection is empty, trigger initial indexing
    if collection.count() == 0:
        index_knowledge_base(force=True)

    results = collection.query(
        query_texts=[query],
        n_results=min(n_results, max(1, collection.count()))
    )

    documents = results.get("documents", [[]])[0]
    metadatas = results.get("metadatas", [[]])[0]
    distances = results.get("distances", [[]])[0] if results.get("distances") else []

    formatted_passages = []
    for idx, doc in enumerate(documents):
        meta = metadatas[idx] if idx < len(metadatas) else {}
        source = meta.get("source", "SOP")
        section = meta.get("section", "")
        dist = distances[idx] if idx < len(distances) else None

        formatted_passages.append({
            "source": source,
            "section": section,
            "text": doc,
            "distance": dist,
        })

    # Create compiled context string for AI agent
    context_text = "\n\n---\n\n".join([
        f"**[Source: {p['source']} - {p['section']}]**\n{p['text']}"
        for p in formatted_passages
    ])

    return {
        "query": query,
        "match_count": len(formatted_passages),
        "context": context_text,
        "passages": formatted_passages
    }


# Auto-index on load if collection is empty
try:
    if get_or_create_collection().count() == 0:
        index_knowledge_base(force=True)
except Exception as e:
    print(f"ChromaDB initialization note: {e}")
