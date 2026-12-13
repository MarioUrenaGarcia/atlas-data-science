---
id: modelo-de-promedios-moviles-ma-q
titulo: Modelo de promedios móviles MA(q)
titulo_en: Moving average model MA(q)
alias:
  - MA(q)
  - proceso de medias móviles
  - modelo MA
modulo: 11
submodulo: '11.3'
orden: 2
nivel: intermedio
prerrequisitos:
  - funcion-de-autocorrelacion
  - ruido-blanco
etiquetas:
  - modelos lineales
  - choques
  - memoria corta
  - identificación
resumen: >
  Un modelo MA(q) escribe el valor actual como el choque de hoy más una combinación de los q choques anteriores. Su memoria
  dura exactamente q periodos: la ACF se corta después del rezago q.
formula: 'y_t = \mu + \varepsilon_t + \theta_1 \varepsilon_{t-1} + \cdots + \theta_q \varepsilon_{t-q}'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: ma
    ma: [0.8, 0.4]
referencias:
  - clave: hyndman-fpp
  - clave: brockwell-davis
publicado: true
---

## Intuición

Una fábrica de muebles recibe cada semana pedidos sorpresa. Un pedido grande no solo eleva la producción de esta semana: parte del trabajo se termina la semana siguiente. La producción de cada semana es entonces la mezcla del choque de esta semana y de una fracción del de la semana pasada. Después de eso, el pedido ya no deja rastro.

Ese es el **modelo de promedios móviles**: la serie es una combinación de los choques recientes, no de sus propios valores pasados. Como cada choque influye en $q + 1$ periodos y luego desaparece, dos valores separados por más de $q$ periodos no comparten ningún choque y su correlación es exactamente cero. Esa memoria finita es la huella que se busca en la ACF. El nombre confunde un poco: no tiene relación con el promedio móvil que se usa para suavizar.

## Definición

:::definicion[Modelo MA(q)]
Un proceso sigue un **modelo de promedios móviles de orden $q$** si

$$
y_t = \mu + \varepsilon_t + \theta_1 \varepsilon_{t-1} + \cdots + \theta_q \varepsilon_{t-q}, \qquad \varepsilon_t \sim \mathrm{RB}(0, \sigma^2),
$$

o $y_t = \mu + \theta(B)\,\varepsilon_t$ con $\theta(B) = 1 + \theta_1 B + \cdots + \theta_q B^q$. Es siempre estacionario, con

$$
\gamma(0) = \sigma^2 \sum_{j=0}^{q} \theta_j^2, \qquad \gamma(h) = \sigma^2 \sum_{j=0}^{q-h} \theta_j \theta_{j+h} \ (h \le q), \qquad \gamma(h) = 0 \ (h > q),
$$

donde $\theta_0 = 1$.
:::

:::nota[Qué significa cada símbolo]
- $\mu$: media del proceso.
- $\varepsilon_t$: ruido blanco con varianza $\sigma^2$.
- $\theta_1, \dots, \theta_q$: coeficientes de promedio móvil; $q$: orden; $\theta_0 = 1$.
- $\theta(B)$: polinomio de promedios móviles en el operador de rezago $B$.
- $\gamma(h)$: autocovarianza en el rezago $h$.
:::

## Cómo usar la visualización

Los controles fijan $\theta_1$, $\theta_2$ y la longitud $n$. Al reproducir, la serie aparece por tramos y se recalculan la ACF y la PACF muestrales (barras) junto a las teóricas (puntos), con la banda $\pm 1.96/\sqrt{n}$. El plano complejo muestra las raíces del polinomio MA como círculos; las lecturas indican si el modelo es invertible y dan la media, la varianza con $\sigma^2 = 1$ y $\rho(1)$. Si una raíz entra al círculo, el modelo deja de ser invertible, aunque la serie sigue siendo estacionaria.

Experimentos sugeridos: con el MA(2) inicial, comprobar que la ACF teórica es cero desde el rezago 3 mientras la PACF decae; poner $\theta_2 = 0$ y ver que solo queda la barra del rezago 1; con $\theta_1 = 0.8$, observar que la PACF alterna de signo.

## Ejemplo

MA(1) con $\mu = 10$, $\theta_1 = 0.6$ y $\sigma^2 = 4$.

1. Varianza: $\gamma(0) = 4(1 + 0.36) = 5.44$.
2. Autocovarianza en el rezago 1: $\gamma(1) = 4 \times 0.6 = 2.4$; autocorrelación $\rho(1) = 2.4/5.44 = 0.441$.
3. Para $h \ge 2$, $\rho(h) = 0$.
4. Si el choque de hoy fue $\varepsilon_t = 3$, el pronóstico de mañana es $10 + 0.6 \times 3 = 11.8$, y el de pasado mañana, 10.

:::figura[El MA(1) del ejemplo con μ = 10 y θ = 0.6: ρ(1) = 0.441 y cero desde el rezago 2; con σ² = 1 la varianza es 1.36, que con σ² = 4 da 5.44.]{componente="ARMAGenerator"}
```yaml
modo: ma
ma: [0.6]
constante: 10
```
:::

## Propiedades

- **ACF.** Se corta después del rezago $q$.
- **PACF.** Decae sin cortarse.
- **MA(1).** $\rho(1) = \theta_1/(1 + \theta_1^2)$, que nunca supera 0.5 en valor absoluto.
- **No unicidad.** $\theta_1$ y $1/\theta_1$ dan la misma ACF; se elige la versión invertible, con $|\theta_1| < 1$.

:::figura[θ = 2 da la misma ρ(1) = 0.4 que θ = 0.5, pero su raíz, -0.5, está dentro del círculo: el modelo no es invertible.]{componente="ARMAGenerator"}
```yaml
modo: ma
ma: [2]
```
:::

## Errores comunes

- **Confundirlo con el promedio móvil de suavizamiento.** Promedia choques no observados, no datos.
- **Esperar una ACF de rezago 1 mayor que 0.5 en un MA(1).** Es imposible; si aparece, el modelo es otro.
- **Pronosticar a más de $q$ pasos con algo distinto de la media.** Más allá de $q$, el mejor pronóstico es $\mu$.

:::figura[Con θ = 1 se alcanza el máximo posible de un MA(1), ρ(1) = 0.5, y la raíz queda sobre el círculo unitario.]{componente="ARMAGenerator"}
```yaml
modo: ma
ma: [1]
```
:::

## Conexiones

Se construye con [[ruido-blanco]] y se identifica con la [[funcion-de-autocorrelacion]]. La [[invertibilidad-y-causalidad]] fija la elección de sus coeficientes, y combinado con el [[modelo-autorregresivo-ar-p]] forma el [[modelo-arma]].

## Formulario

:::formula[Modelo MA(q)]
$$
y_t = \mu + \varepsilon_t + \theta_1 \varepsilon_{t-1} + \cdots + \theta_q \varepsilon_{t-q}
$$

- $\mu$: media; $\theta_j$: coeficientes; $\varepsilon_t$: ruido blanco.
:::

:::formula[Autocovarianzas]
$$
\gamma(h) = \sigma^2 \sum_{j=0}^{q-h} \theta_j \theta_{j+h} \ (h \le q), \qquad \gamma(h) = 0 \ (h > q)
$$

- $\theta_0 = 1$; $\sigma^2$: varianza del ruido; $h$: rezago.
:::

:::formula[Autocorrelación de un MA(1)]
$$
\rho(1) = \frac{\theta_1}{1 + \theta_1^2}
$$

- $\theta_1$: coeficiente del MA(1).
:::
