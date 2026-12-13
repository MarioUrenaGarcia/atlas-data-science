---
id: modelo-autorregresivo-ar-p
titulo: Modelo autorregresivo AR(p)
titulo_en: Autoregressive model AR(p)
alias:
  - AR(p)
  - autorregresión
  - modelo AR
modulo: 11
submodulo: '11.3'
orden: 1
nivel: intermedio
prerrequisitos:
  - funcion-de-autocorrelacion-parcial
  - estacionariedad-en-series-temporales
etiquetas:
  - modelos lineales
  - autorregresión
  - estacionariedad
  - pronóstico
resumen: >
  Un modelo AR(p) explica el valor actual como una combinación lineal de sus p valores anteriores más un choque aleatorio.
  Su ACF decae poco a poco y su PACF se corta después del rezago p.
formula: 'y_t = c + \phi_1 y_{t-1} + \cdots + \phi_p y_{t-p} + \varepsilon_t'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: ar
    ar: [0.9]
referencias:
  - clave: hyndman-fpp
  - clave: brockwell-davis
publicado: true
---

## Intuición

La temperatura del agua de una presa cambia despacio: la de hoy se parece a la de ayer, y algo a la de anteayer. Un **modelo autorregresivo** escribe esa idea como una regresión de la serie sobre sus propios valores pasados. En un AR(1), el valor de hoy es una fracción $\phi$ del de ayer más un choque nuevo; si $\phi = 0.8$, un día caluroso deja un 80 % de su exceso al día siguiente, un 64 % al otro, y así se va disipando.

Con más rezagos aparecen comportamientos más ricos. Un AR(2) con ciertos coeficientes produce oscilaciones amortiguadas, como un péndulo con fricción: la serie tiende a subir y bajar con un ritmo casi regular. La condición para que el modelo sea estacionario, que los choques se disipen en lugar de acumularse, depende de las raíces de un polinomio formado con los coeficientes.

## Definición

:::definicion[Modelo AR(p)]
Un proceso $\{y_t\}$ sigue un **modelo autorregresivo de orden $p$** si

$$
y_t = c + \phi_1 y_{t-1} + \cdots + \phi_p y_{t-p} + \varepsilon_t, \qquad \varepsilon_t \sim \mathrm{RB}(0, \sigma^2),
$$

o, con el operador de rezago, $\phi(B)\,y_t = c + \varepsilon_t$ con $\phi(B) = 1 - \phi_1 B - \cdots - \phi_p B^p$. Es estacionario (causal) si todas las raíces de $\phi(z) = 0$ están fuera del círculo unitario; entonces su media es $\mu = c/(1 - \phi_1 - \cdots - \phi_p)$.
:::

:::nota[Qué significa cada símbolo]
- $y_t$: valor en el momento $t$; $c$: constante.
- $\phi_1, \dots, \phi_p$: coeficientes autorregresivos; $p$: orden.
- $\varepsilon_t$: ruido blanco con varianza $\sigma^2$.
- $B$: operador de rezago; $\phi(B)$: polinomio autorregresivo.
- $\mu$: media del proceso estacionario.
:::

## Cómo usar la visualización

Los controles fijan $\phi_1$, $\phi_2$ y la longitud $n$. Al reproducir, la serie aparece por tramos y, conforme crece, se recalculan la ACF y la PACF muestrales (barras) junto a las teóricas (puntos), con la banda $\pm 1.96/\sqrt{n}$. Al lado, el plano complejo muestra el círculo unitario y las raíces del polinomio $\phi(z)$ como cruces. Las lecturas dan la media, la varianza con $\sigma^2 = 1$ y $\rho(1)$ teórica y muestral. Si una raíz queda dentro del círculo, el proceso no es estacionario y la serie no se simula.

Experimentos sugeridos: con $\phi_1 = 0.9$ ver la ACF que decae despacio y la PACF con una sola barra fuera de la banda; con $\phi_1 = 1.2$ y $\phi_2 = -0.5$ observar raíces complejas, ondas en la serie y una ACF senoidal amortiguada; subir $\phi_2$ hasta que una cruz entre al círculo.

## Ejemplo

AR(1) con $c = 2$, $\phi = 0.6$ y $\sigma^2 = 1$.

1. Media: $\mu = 2/(1 - 0.6) = 5$.
2. Varianza: $\gamma(0) = 1/(1 - 0.36) = 1.5625$.
3. Si hoy $y_t = 8$, el pronóstico de mañana es $2 + 0.6 \times 8 = 6.8$, y el de pasado mañana $2 + 0.6 \times 6.8 = 6.08$: se acerca a la media 5.
4. Raíz del polinomio $1 - 0.6z$: $z = 1/0.6 = 1.67$, fuera del círculo unitario.

:::figura[El AR(1) del ejemplo con c = 2 y φ = 0.6: media 5, varianza 1.5625, ρ(1) = 0.6 y la raíz 1.67 fuera del círculo unitario.]{componente="ARMAGenerator"}
```yaml
modo: ar
ar: [0.6]
constante: 2
```
:::

## Propiedades

- **ACF.** Decae de forma geométrica o como senoidal amortiguada; nunca se corta.
- **PACF.** Se corta después del rezago $p$.
- **AR(1).** $\rho(h) = \phi^h$ y es estacionario si y solo si $|\phi| < 1$.
- **AR(2).** Es estacionario si $\phi_1 + \phi_2 < 1$, $\phi_2 - \phi_1 < 1$ y $|\phi_2| < 1$.

:::figura[Un AR(2) con φ₁ = 1.2 y φ₂ = -0.5: raíces complejas, serie con ondas, ACF senoidal amortiguada y PACF que se corta después del rezago 2.]{componente="ARMAGenerator"}
```yaml
modo: ar
ar: [1.2, -0.5]
```
:::

## Errores comunes

- **Revisar estacionariedad solo con $|\phi_i| < 1$.** En un AR(2), $\phi_1 = 0.5$ y $\phi_2 = 0.6$ no es estacionario aunque ambos sean menores que 1.
- **Confundir la constante $c$ con la media.** La media es $c/(1 - \sum \phi_i)$.
- **Elegir $p$ con la ACF.** El orden se lee en la PACF.

:::figura[Con φ₁ = 0.5 y φ₂ = 0.6 ambos coeficientes son menores que 1, pero una raíz, 0.94, cae dentro del círculo: el proceso no es estacionario.]{componente="ARMAGenerator"}
```yaml
modo: ar
ar: [0.5, 0.6]
```
:::

## Conexiones

Se identifica con la [[funcion-de-autocorrelacion-parcial]] y requiere [[estacionariedad-en-series-temporales]], que se juzga con las [[raices-del-polinomio-caracteristico-y-circulo-unitario]]. Junto con el [[modelo-de-promedios-moviles-ma-q]] forma el [[modelo-arma]].

## Formulario

:::formula[Modelo AR(p)]
$$
y_t = c + \phi_1 y_{t-1} + \cdots + \phi_p y_{t-p} + \varepsilon_t
$$

- $c$: constante; $\phi_i$: coeficientes; $\varepsilon_t$: ruido blanco.
:::

:::formula[Media]
$$
\mu = \frac{c}{1 - \phi_1 - \cdots - \phi_p}
$$

- Válida si el proceso es estacionario.
:::

:::formula[AR(1)]
$$
\gamma(0) = \frac{\sigma^2}{1 - \phi^2}, \qquad \rho(h) = \phi^h
$$

- $\phi$: coeficiente; $\sigma^2$: varianza del ruido; $h$: rezago.
:::
