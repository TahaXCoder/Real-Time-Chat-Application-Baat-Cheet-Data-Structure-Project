import React from 'react'
import '../App.css';
import LogoIcon from './LogoIcon';

const Header = () => {
  return (
    <div className='head'>
      <LogoIcon className='icon' />
      <h1>BaatCheet</h1>
    </div>
  )
}

export default Header