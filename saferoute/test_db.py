import sys
import traceback

try:
    import asyncio
    from app.db.session import engine

    async def main():
        print("Connecting with engine...")
        async with engine.begin() as conn:
            print("Successfully connected!")
            with open("db_success.txt", "w") as f:
                f.write("Connected!")

    asyncio.run(main())
except Exception as e:
    with open("db_error.txt", "w") as f:
        f.write(traceback.format_exc())
