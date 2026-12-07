export default function Hero() {
  return (
    <section className="hero">
      <div>
        <h1>Books for your faith, your studies and your everyday life.</h1>
        <p>
          Every title is chosen to help you grow. Pay once with PayFast and your download lands in your inbox straight away.
        </p>
        <div className="cta">
          <a className="btn" href="#library">Browse the library</a>
          <a className="btn ghost" href="#about">About TICU</a>
        </div>
      </div>
      <div className="stage" aria-hidden="true">
        <div className="cover c2">
          <span className="ct">Anele and the Moon</span>
          <span className="ca">Busi Mthembu</span>
        </div>
        <div className="cover c1">
          <span className="ct">Habits of Grace</span>
          <span className="ca">Joy Mwangi</span>
        </div>
        <div className="cover c3">
          <span className="ct">Maths Made Easy</span>
          <span className="ca">Pieter van Wyk</span>
        </div>
      </div>
    </section>
  );
}