---
id: deficit-esperado-expected-shortfall
titulo: Déficit esperado (Expected Shortfall)
titulo_en: Expected shortfall
alias:
  - ES
  - CVaR
  - VaR condicional
  - expected shortfall
modulo: 11
submodulo: '11.5'
orden: 10
nivel: avanzado
prerrequisitos:
  - valor-en-riesgo-var
etiquetas:
  - riesgo
  - colas
  - finanzas
  - medidas coherentes
resumen: >
  El déficit esperado es la pérdida promedio en los peores casos, los que superan el valor en riesgo. A diferencia del VaR,
  mide el tamaño de la cola y es una medida coherente de riesgo.
formula: '\mathrm{ES}_\alpha = \mathbb{E}[L \mid L \ge \mathrm{VaR}_\alpha]'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: deficit-esperado
    distribucion: t3
    nivel: 0.99
referencias:
  - clave: tsay
publicado: true
---

## Intuición

Dos carteras pueden tener el mismo VaR al 99 % y riesgos muy distintos. En la primera, el peor 1 % de los días pierde un poco más que el VaR; en la segunda, ese 1 % incluye pérdidas catastróficas. El VaR no distingue entre ellas porque solo marca dónde empieza la cola. El **déficit esperado** responde la pregunta siguiente: cuando el día es malo, más allá del VaR, ¿cuánto se pierde en promedio?

Por eso los reguladores bancarios lo han adoptado en lugar del VaR para el riesgo de mercado. Además cumple la subaditividad: diversificar nunca aumenta el déficit esperado, algo que el VaR no garantiza.

## Definición

:::definicion[Déficit esperado]
Para una pérdida $L$ con distribución continua,

$$
\mathrm{ES}_\alpha = \mathbb{E}[L \mid L \ge \mathrm{VaR}_\alpha] = \frac{1}{1 - \alpha}\int_\alpha^1 \mathrm{VaR}_u\,du.
$$

Si $L = \sigma z$ con $z \sim \mathcal{N}(0, 1)$,

$$
\mathrm{ES}_\alpha = \sigma\,\frac{\varphi(z_\alpha)}{1 - \alpha},
$$

con $\varphi$ la densidad normal estándar.
:::

:::nota[Qué significa cada símbolo]
- $L$: pérdida; $\alpha$: nivel de confianza.
- $\mathrm{VaR}_u$: valor en riesgo al nivel $u$.
- $\sigma$: desviación estándar de la pérdida; $z_\alpha$: cuantil normal; $\varphi$: densidad normal.
:::

## Cómo usar la visualización

Se dibuja la densidad de la pérdida, normal o $t$ de Student escalada a la misma desviación estándar según el selector; los controles fijan el nivel $\alpha$ y la desviación. Al reproducir, primero aparece la densidad, después la línea del VaR y al final la cola sombreada más allá de él con el déficit esperado, el promedio de esa cola, marcado. Las lecturas dan el VaR y el déficit esperado del nivel elegido, el déficit esperado con la normal y el VaR al 99 %.

Experimentos sugeridos: con la $t$ de 3 grados de libertad al 99 %, comparar su déficit esperado con el de la normal; mover $\alpha$ de 0.95 a 0.995 y ver cómo se separan VaR y déficit esperado.

## Ejemplo

Pérdida normal con $\sigma = 1.5\,\%$ y $\alpha = 0.975$.

1. $z_{0.975} = 1.960$ y $\varphi(1.960) = 0.05845$.
2. $\mathrm{ES} = 1.5 \times 0.05845/0.025 = 3.51\,\%$.
3. Al 99 %: $\mathrm{VaR} = 1.5 \times 2.326 = 3.49\,\%$. Bajo normalidad, el ES al 97.5 % y el VaR al 99 % casi coinciden, razón de la equivalencia regulatoria entre ambos niveles.

:::figura[La pérdida normal del ejemplo con σ = 1.5 % y α = 0.975: déficit esperado 3.51 %, casi igual al VaR al 99 %, 3.49 %.]{componente="TimeSeriesDecomposer"}
```yaml
modo: deficit-esperado
distribucion: normal
nivel: 0.975
volatilidad: 1.5
```
:::

## Propiedades

- **Coherente.** Es subaditivo, monótono, homogéneo e invariante a traslaciones.
- **$\mathrm{ES}_\alpha \ge \mathrm{VaR}_\alpha$** siempre.
- **Sensible a las colas.** Cambia mucho con la distribución supuesta.

## Errores comunes

- **Estimarlo con pocas violaciones.** Al 99 % y un año de datos, el promedio usa dos o tres observaciones.
- **Suponer normalidad.** La subestimación es mayor que en el VaR.
- **Confundirlo con la pérdida esperada.** Es una media condicional a la cola, no la media de toda la distribución.

## Conexiones

Complementa el [[valor-en-riesgo-var]] con una [[esperanza-condicional]] sobre la cola y depende de las colas descritas en los [[hechos-estilizados-de-series-financieras]].

## Formulario

:::formula[Déficit esperado]
$$
\mathrm{ES}_\alpha = \mathbb{E}[L \mid L \ge \mathrm{VaR}_\alpha]
$$

- $L$: pérdida; $\alpha$: nivel.
:::

:::formula[Caso normal]
$$
\mathrm{ES}_\alpha = \sigma\,\frac{\varphi(z_\alpha)}{1 - \alpha}
$$

- $\varphi$: densidad normal estándar; $z_\alpha$: cuantil.
:::
