import os
import json
from pymongo import MongoClient, UpdateOne
from datetime import datetime

# Configuration
MONGO_URI = "mongodb://iageadmin:iagepassword2026@localhost:27017/iagemais_dt?authSource=admin"
SOURCE_DIR = "/home/jonathan/projetos/iagemais/livros-nosql"

def ingest():
    client = MongoClient(MONGO_URI)
    db = client.get_database()
    books_col = db.books
    pages_col = db.pages

    # Get all book directories
    book_dirs = [d for d in os.listdir(SOURCE_DIR) if os.path.isdir(os.path.join(SOURCE_DIR, d))]
    print(f"Found {len(book_dirs)} books to ingest.")

    for book_name in book_dirs:
        try:
            book_path = os.path.join(SOURCE_DIR, book_name)
            metadata_file = os.path.join(book_path, "metadata.json")
            pages_path = os.path.join(book_path, "pages")

            if not os.path.exists(metadata_file):
                print(f"Skipping {book_name}: metadata.json not found.")
                continue

            with open(metadata_file, 'r') as f:
                metadata = json.load(f)

            # Upsert book
            book_doc = {
                "book_name": metadata["book_name"],
                "file_hash": metadata["file_hash"],
                "total_pages": metadata["total_pages"],
                "extraction_date": metadata.get("extraction_date"),
                "engine": metadata.get("engine", "PyMuPDF-Granular-V1"),
                "updated_at": datetime.utcnow()
            }
            
            books_col.update_one(
                {"file_hash": metadata["file_hash"]},
                {"$set": book_doc},
                upsert=True
            )
            
            book_record = books_col.find_one({"file_hash": metadata["file_hash"]})
            book_id = book_record["_id"]
            
            print(f"Ingesting: {metadata['book_name']}")

            if not os.path.exists(pages_path):
                print(f"  Error: pages directory not found.")
                continue

            page_files = sorted([f for f in os.listdir(pages_path) if f.endswith('.json')])
            bulk_ops = []
            chunk_size = 100

            for i, page_file in enumerate(page_files):
                try:
                    with open(os.path.join(pages_path, page_file), 'r') as f:
                        page_data = json.load(f)
                    
                    page_upsert = {
                        "book_id": book_id,
                        "page_num": page_data["page_num"],
                        "html_content": page_data["html_content"],
                        "page_hash": page_data["page_hash"],
                        "metadata": page_data.get("metadata", {}),
                        "updated_at": datetime.utcnow()
                    }
                    
                    bulk_ops.append(
                        UpdateOne(
                            {"book_id": book_id, "page_num": page_data["page_num"]},
                            {"$set": page_upsert},
                            upsert=True
                        )
                    )

                    if len(bulk_ops) >= chunk_size:
                        pages_col.bulk_write(bulk_ops)
                        bulk_ops = []
                except Exception as e:
                    print(f"  Error in file {page_file}: {str(e)[:100]}")

            if bulk_ops:
                pages_col.bulk_write(bulk_ops)
                print(f"  Completed {len(page_files)} pages.")
        except Exception as e:
            print(f"Failed to process book {book_name}: {str(e)}")

    print("Ingestion completed successfully.")

if __name__ == "__main__":
    ingest()
