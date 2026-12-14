import { ArrowRight, ArrowUpRight, Github, Linkedin } from 'lucide-react'
import { Link } from 'react-router'
import { Header } from '../components/Header'
import { ProfilePhoto } from '../components/ProfilePhoto'

const profiles = [
  { name: 'LinkedIn', url: 'https://www.linkedin.com/in/ghatalamaulik/', Icon: Linkedin },
  { name: 'GitHub', url: 'https://github.com/maulikghatala', Icon: Github },
]

export function Home() {
  return <>
    <title>Maulik Ghatala · My Personal Knowledge Graph</title>
    <Header />
    <main className="wrap intro">
      <div className="intro-heading">
        <h1>Hi, I’m <em>Maulik.</em></h1>
        <ProfilePhoto />
      </div>
      <div className="intro-copy">
        <p>
          I’m a software engineer, and this is my personal knowledge base.
          I write here to make sense of what I’m learning.
        </p>
        <p>
          Most of my notes start with an idea from an article, a blog post, or a
          research paper. I work through it in my own words and link back to the original.
        </p>
        <p>
          Lately, I’ve been reading about distributed systems and AI agents. I keep
          wondering how much an agent needs to remember to pick up where it left off.
        </p>
        <p>Feel free to look around and read whatever catches your eye.</p>
      </div>
      <div className="intro-links">
        <Link className="button primary" to="/library">Explore the library <ArrowRight /></Link>
        <div className="profile-links">
          {profiles.map(({ name, url, Icon }) =>
            <a key={name} href={url} target="_blank" rel="noreferrer">
              <Icon size={17} />{name}<ArrowUpRight size={14} />
            </a>
          )}
        </div>
      </div>
    </main>
  </>
}
