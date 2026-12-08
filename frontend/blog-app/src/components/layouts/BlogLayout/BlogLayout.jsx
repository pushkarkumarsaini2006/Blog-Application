import React from 'react'
import BlogNavbar from './BlogNavbar'
import Footer from '../Footer'

const BlogLayout = ({children, activeMenu}) => {
  return (
    <div className="min-h-screen">
      <BlogNavbar activeMenu={activeMenu} />

      <main className="container mx-auto mt-8 px-5 md:mt-12 md:px-8">{children}</main>

      <Footer />
    </div>
  )
}

export default BlogLayout