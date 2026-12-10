import { FirstLessonApp } from "@/components/lesson/first-lesson-app";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col break-keep px-4 py-6">
      <FirstLessonApp />
    </main>
  );
}
