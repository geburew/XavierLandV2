export interface Skill {
  name: string;
  use: string;
  role: string;
}

export function SkillCard({ skill }: { skill: Skill }) {
  return (
    <div className="skill-card">
      <h3>{skill.name}</h3>
      <p>{skill.use}</p>
      <p className="mono-note" style={{ marginTop: '0.4rem' }}>
        {skill.role}
      </p>
    </div>
  );
}
