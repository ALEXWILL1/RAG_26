import { motion, useReducedMotion } from "motion/react";

const topics =
  "Cari lowongan   ·   Review CV ATS   ·   Latihan wawancara   ·   Arah karier   ·   ";

export default function TopicDivider() {
  const reduceMotion = useReducedMotion();

  return (
   <div className="topic-divider" aria-hidden="true">
        <motion.div
         className="topic-divider-track"
    initial={{ x: "0%" }}
    animate={{ x: reduceMotion ? "0%" : "-50%" }}
    transition={{
      duration: 40,
      ease: "linear",
      repeat: reduceMotion ? 0 : Infinity,
    }}
  >
    <span>{topics.repeat(4)}</span>
    <span>{topics.repeat(4)}</span>
  </motion.div>
</div>
  );
}