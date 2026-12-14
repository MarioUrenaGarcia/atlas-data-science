---
id: modelo-egarch
titulo: Modelo EGARCH
titulo_en: EGARCH model
alias:
  - GARCH exponencial
  - EGARCH(1,1)
modulo: 11
submodulo: '11.5'
orden: 6
nivel: avanzado
prerrequisitos:
  - modelo-garch
etiquetas:
  - volatilidad
  - asimetría
  - efecto apalancamiento
  - finanzas
resumen: >
  El EGARCH modela el logaritmo de la varianza condicional, de modo que no necesita restricciones de signo, y permite que
  las caídas eleven la volatilidad más que las subidas del mismo tamaño.
formula: '\log\sigma_t^2 = \omega + \alpha(|z_{t-1}| - \mathbb{E}|z_{t-1}|) + \gamma z_{t-1} + \beta\log\sigma_{t-1}^2'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: egarch
    alpha: 0.2
    gamma: -0.15
    beta: 0.95
referencias:
  - clave: tsay
publicado: true
---

## Intuición

En los mercados accionarios, una caída del 3 % asusta más que una subida del 3 %: la volatilidad de los días siguientes suele subir más después de la caída. El GARCH no puede reproducirlo porque usa el cuadrado de la sorpresa, que borra el signo. Nelson propuso el **EGARCH**, que trabaja con el logaritmo de la varianza y separa dos efectos de la sorpresa estandarizada: su tamaño, que siempre eleva la volatilidad, y su signo, que la eleva más si es negativo cuando $\gamma < 0$.

Al modelar el logaritmo, la varianza siempre es positiva sin imponer restricciones a los parámetros, lo que facilita la estimación.

## Definición

:::definicion[Modelo EGARCH(1,1)]
Con $a_t = \sigma_t z_t$,

$$
\log\sigma_t^2 = \omega + \alpha\left(|z_{t-1}| - \mathbb{E}|z_{t-1}|\right) + \gamma\,z_{t-1} + \beta\log\sigma_{t-1}^2,
$$

donde $\mathbb{E}|z| = \sqrt{2/\pi}$ si $z$ es normal. El proceso es estacionario si $|\beta| < 1$. Con $\gamma < 0$, una sorpresa negativa eleva más la varianza que una positiva del mismo tamaño.
:::

:::nota[Qué significa cada símbolo]
- $z_{t-1} = a_{t-1}/\sigma_{t-1}$: sorpresa estandarizada.
- $\alpha$: efecto del tamaño de la sorpresa; $\gamma$: efecto de su signo.
- $\beta$: persistencia del logaritmo de la varianza; $\omega$: constante.
:::

## Cómo usar la visualización

A la izquierda, la curva de impacto de noticias: el cambio en $\log\sigma_t^2$ como función del choque estandarizado $z_{t-1}$, con los puntos de $z = -2$ y $z = +2$ marcados. Los controles mueven $\alpha$, $\gamma$ y $\beta$. A la derecha, una serie simulada con su banda $\pm 2\sigma_t$, que aparece por tramos al reproducir. El encabezado y las lecturas dan el factor por el que se multiplica la varianza tras cada choque.

Experimentos sugeridos: con $\gamma = 0$, ver una curva simétrica en forma de V; con $\gamma = -0.1$, ver que la rama izquierda se empina; con $\gamma$ positivo, ver que las subidas pesan más que las caídas.

## Ejemplo

$\alpha = 0.15$, $\gamma = -0.08$, $\beta = 0.97$, con $z$ normal ($\mathbb{E}|z| = 0.798$). Efecto inmediato sobre $\log\sigma_t^2$:

1. $z_{t-1} = -2$: $0.15(2 - 0.798) - 0.08(-2) = 0.180 + 0.160 = 0.340$; la varianza se multiplica por $e^{0.340} = 1.40$.
2. $z_{t-1} = +2$: $0.180 - 0.160 = 0.020$; se multiplica por 1.02.
3. La caída eleva la varianza 40 % y la subida apenas 2 %.

:::figura[El EGARCH del ejemplo: tras z = -2 la varianza se multiplica por 1.40 y tras z = +2 por 1.02.]{componente="TimeSeriesDecomposer"}
```yaml
modo: egarch
alpha: 0.15
gamma: -0.08
beta: 0.97
```
:::

## Propiedades

- **Sin restricciones de signo.** La varianza siempre es positiva.
- **Asimetría.** Controlada por $\gamma$.
- **Persistencia.** La da $\beta$ directamente.

## Errores comunes

- **Leer $\gamma$ con el signo cambiado.** El efecto apalancamiento corresponde a $\gamma < 0$ en esta parametrización.
- **Comparar $\beta$ con el $\beta$ del GARCH.** Actúan sobre escalas distintas.
- **Olvidar el término $\mathbb{E}|z|$.** Depende de la distribución supuesta.

:::figura[Con γ = +0.08, el signo contrario, la curva se inclina hacia la derecha: las subidas elevarían más la volatilidad, al revés del efecto apalancamiento.]{componente="TimeSeriesDecomposer"}
```yaml
modo: egarch
alpha: 0.15
gamma: 0.08
beta: 0.97
```
:::

## Conexiones

Extiende el [[modelo-garch]] con asimetría, igual que el [[modelo-gjr-garch]], y reproduce el efecto apalancamiento de los [[hechos-estilizados-de-series-financieras]].

## Formulario

:::formula[Varianza EGARCH(1,1)]
$$
\log\sigma_t^2 = \omega + \alpha(|z_{t-1}| - \mathbb{E}|z_{t-1}|) + \gamma z_{t-1} + \beta\log\sigma_{t-1}^2
$$

- $z_{t-1}$: sorpresa estandarizada; $\alpha$: tamaño; $\gamma$: signo; $\beta$: persistencia.
:::

:::formula[Valor absoluto esperado de una normal estándar]
$$
\mathbb{E}|z| = \sqrt{2/\pi} \approx 0.798
$$

- $z \sim \mathcal{N}(0, 1)$.
:::
