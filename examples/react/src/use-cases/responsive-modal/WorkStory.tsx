import { hunt, mysteries } from './demo'

export function WorkStory() {
  return (
    <div className="story">
      <ol>
        {hunt.map(({ title, text }) => (
          <li key={title}>
            <h3 className="work-title">{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
      {mysteries.map(({ title, text }) => (
        <div key={title}>
          <h3>{title}</h3>
          <p>{text}</p>
        </div>
      ))}
    </div>
  )
}
