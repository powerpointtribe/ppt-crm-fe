import Layout from '@/components/Layout'
import UnitApps from '@/pages/MyUnit/UnitApps'

/** Every app the signed-in person can open. */
export default function Apps() {
  return (
    <Layout title="Apps" subtitle="Locked apps need an administrator to give you access">
      <UnitApps />
    </Layout>
  )
}
