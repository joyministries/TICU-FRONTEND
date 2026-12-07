export default function Facts() {
  const facts = [
    { title: 'Download straight away', desc: 'Your book arrives as soon as you pay.' },
    { title: 'Pay with PayFast', desc: 'Card, instant EFT and more.' },
    { title: 'See prices your way', desc: 'Switch currency at the top of the page.' },
    { title: 'Read on any device', desc: 'PDF and EPUB formats.' },
  ];

  return (
    <div className="facts">
      {facts.map((fact, i) => (
        <div key={i} className={i > 0 ? 'with-border' : ''}>
          <strong>{fact.title}</strong>
          {fact.desc}
        </div>
      ))}
    </div>
  );
}