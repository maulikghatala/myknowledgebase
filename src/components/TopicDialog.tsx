import { useNavigate, useRevalidator } from 'react-router'
import { icons, type Topic, type TopicIcon } from '../../shared/model'
import { api } from '../api'
import { Dialog } from './Dialog'
import { TopicMark } from './TopicMark'

export type TopicAction = { type: 'add' } | { type: 'edit' | 'delete'; topic: Topic }

interface Props {
  action: TopicAction
  close: () => void
}

export function TopicDialog({ action, close }: Props) {
  const { revalidate } = useRevalidator()
  const navigate = useNavigate()
  const topic = action.type === 'add' ? undefined : action.topic
  if (action.type === 'delete') {
    return <Dialog title="Delete topic?" submit="Delete topic" close={close} onSubmit={async () => {
      await api.removeTopic(action.topic.id)
      await navigate('/library', { replace: true })
    }}>
      <p>“{action.topic.title}” and everything inside it will be permanently deleted. This cannot be undone.</p>
    </Dialog>
  }

  return <Dialog title={topic ? 'Edit topic' : 'Add Topic'} submit={topic ? 'Save changes' : 'Create topic'}
    close={close} onSubmit={async form => {
      await api.saveTopic({
        title: String(form.get('title')),
        description: String(form.get('description')),
        icon: form.get('icon') as TopicIcon,
      }, topic?.id)
      await revalidate()
    }}>
    <label>Topic name<input name="title" defaultValue={topic?.title} maxLength={200} required /></label>
    <label>Description <span className="optional">(optional)</span>
      <textarea rows={3} maxLength={280} name="description" defaultValue={topic?.description} />
    </label>
    <fieldset>
      <legend>Topic icon</legend>
      <div className="icon-grid">{icons.map(icon =>
        <label key={icon} title={icon}>
          <input type="radio" name="icon" aria-label={icon} value={icon}
            defaultChecked={icon === (topic?.icon || 'book')} />
          <TopicMark icon={icon} />
        </label>
      )}</div>
    </fieldset>
  </Dialog>
}
