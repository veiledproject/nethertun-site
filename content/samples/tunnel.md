+++
render = false
+++

```rust
use std::net::UdpSocket;

use nethertun::{Config, Resolvers, Route, Tag, Tun};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let config = Config::new("tun0")
        .with_tag(Tag::new(201)?) // clears what a killed run left
        .with_mtu(1400)
        .with_address("10.9.0.2/24".parse()?)
        .with_route(Route::new("10.8.0.0/16".parse()?).preferred())
        .with_resolvers(Resolvers::new(["10.9.0.1".parse()?]).preferred());
    let tun = Tun::create(&config)?;

    // Your own connection stays outside the tunnel.
    let uplink = UdpSocket::bind("0.0.0.0:0")?;
    tun.protect(&uplink)?;

    // Packets for 10.8.0.0/16 arrive here, and so do DNS queries.
    let mut packet = vec![0; 65_535];
    loop {
        let n = tun.read(&mut packet)?;
        println!("{n} bytes");
    }
}
```
