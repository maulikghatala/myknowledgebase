import { ArrowRight, FileText, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useLoaderData } from 'react-router'
import type { Library } from '../../shared/model'
import { Header } from '../components/Header'
import { Menu } from '../components/Menu'
import { TopicDialog, type TopicAction } from '../components/TopicDialog'
import { TopicMark } from '../components/TopicMark'
import { articleCount } from '../data'

export function LibraryPage() {
  const { topics } = useLoaderData<Library>()
  const [action, setAction] = useState<TopicAction>()
  const total = topics.reduce((sum, topic) => sum + topic.count, 0)
  return <>
    <title>My Personal Knowledge Graph</title>
    <Header />
    <main className="wrap library">
      <h1>My Personal Knowledge Graph</h1>
      <section aria-labelledby="topics-title">
        <div className="section-heading">
          <h2 id="topics-title">Topics</h2>
          <span>{topics.length} {topics.length === 1 ? 'topic' : 'topics'} <b>·</b> {articleCount(total)}</span>
        </div>
        <div className="topic-grid">
          {topics.map(topic => <article className="topic-card" key={topic.id}>
            <div className="card-top">
              <TopicMark icon={topic.icon} />
              <Menu label={'Options for ' + topic.title} actions={[
                { label: 'Edit topic', icon: Pencil, run: () => setAction({ type: 'edit', topic }) },
                { label: 'Delete topic', icon: Trash2, run: () => setAction({ type: 'delete', topic }) },
              ]} />
            </div>
            <h3><Link to={'/topics/' + topic.id}>{topic.title}</Link></h3>
            {topic.description && <p>{topic.description}</p>}
            <div className="card-meta">
              <FileText size={15} /><span>{articleCount(topic.count)}</span>
              <ArrowRight size={19} className="card-arrow" />
            </div>
          </article>)}
          <button className="topic-card add-card" onClick={() => setAction({ type: 'add' })}>
            <span><Plus size={23} strokeWidth={1.6} /></span> Add Topic
          </button>
        </div>
      </section>
    </main>
    {action && <TopicDialog action={action} close={() => setAction(undefined)} />}
  </>
}
