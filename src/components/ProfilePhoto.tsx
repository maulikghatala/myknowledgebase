import { Camera, ImageUp, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLoaderData, useRevalidator } from 'react-router'
import { api } from '../api'
import { Dialog } from './Dialog'
import { Menu } from './Menu'

const formats = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

function Portrait({ image }: { image: Blob }) {
  const ref = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const url = URL.createObjectURL(image)
    ref.current!.src = url
    return () => URL.revokeObjectURL(url)
  }, [image])
  return <img ref={ref} className="portrait" alt="Maulik Ghatala" />
}

export function ProfilePhoto() {
  const photo = useLoaderData()
  const { revalidate } = useRevalidator()
  const picker = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<File | 'remove' | null>(null)
  const [error, setError] = useState('')

  function choose() {
    setError('')
    picker.current?.click()
  }

  async function preview(file: File) {
    if (!formats.includes(file.type) || file.size > 10 * 1024 * 1024) {
      setError('Choose a JPEG, PNG, WebP, or GIF up to 10 MB.')
      return
    }
    const image = new Image()
    image.src = URL.createObjectURL(file)
    try {
      await image.decode()
      setPending(file)
    } catch {
      setError('This image couldn’t be opened. Please choose another photo.')
    } finally {
      URL.revokeObjectURL(image.src)
    }
  }

  return <>
    <input hidden ref={picker} type="file" accept={formats.join(',')} aria-label="Profile photo file"
      onChange={event => {
        const file = event.target.files?.[0]
        if (file) preview(file)
        event.target.value = ''
      }} />
    {photo instanceof Blob ?
      <Menu label="Edit profile photo" className="photo-button" actions={[
        { label: 'Replace photo', icon: ImageUp, run: choose },
        { label: 'Remove photo', icon: Trash2, run: () => { setError(''); setPending('remove') } },
      ]}>
        <Portrait image={photo} />
        <span><Camera size={15} /></span>
      </Menu> :
      <button className="add-photo" type="button" title="Upload profile photo" aria-label="Add photo" onClick={choose}>
        <Camera size={18} /><span>Add photo</span>
      </button>}
    {error && <p className="error" role="alert">{error}</p>}
    {pending && <Dialog title={pending === 'remove' ? 'Remove profile photo?' : 'Profile photo'}
      submit={pending === 'remove' ? 'Remove photo' : 'Save photo'} close={() => setPending(null)}
      onSubmit={async () => {
        if (pending === 'remove') await api.removeProfilePhoto()
        else await api.saveProfilePhoto(pending)
        await revalidate()
      }}>
      {pending === 'remove' ? <p>This will remove your photo from the homepage and local storage.</p> :
        <Portrait image={pending} />}
    </Dialog>}
  </>
}
