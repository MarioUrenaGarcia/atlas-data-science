---
id: modelo-normal-con-gamma-inversa
titulo: Modelo normal con gamma inversa
titulo_en: Normal-inverse-gamma model
alias:
  - normal-gamma inversa
  - prior NIG
  - media y varianza desconocidas
modulo: 7
submodulo: '7.1'
orden: 11
nivel: avanzado
prerrequisitos:
  - modelo-normal-normal
  - distribucion-gamma-inversa
relaciones:
  - tipo: generaliza
    id: modelo-normal-normal
etiquetas:
  - modelos conjugados
  - distribución normal
  - varianza desconocida
  - distribución t de Student
resumen: >
  Prior conjunto conjugado para la media y la varianza de datos normales. La posterior es otra normal con
  gamma inversa; la media marginal sigue una t de Student y la varianza una gamma inversa.
formula: '\mu \mid \sigma^2 \sim \mathcal{N}(\mu_0, \sigma^2/\kappa_0),\quad \sigma^2 \sim \operatorname{GammaInv}(\alpha_0, \beta_0)'
visualizacion:
  componente: ConjugateLab
  parametros:
    modo: normal-gamma-inversa
    mu0: 500
    kappa0: 1
    alpha0: 2
    beta0: 8
    datos: [503.2, 498.7, 501.5, 506.1, 499.4, 502.8, 504.0, 500.3]
    unidad: g
    contexto: Peso de los paquetes de 500 g que llena una máquina; se desconocen tanto el peso medio como la dispersión.
referencias:
  - clave: gelman-bda
    capitulo: '3.3'
  - clave: murphy
  - clave: bishop
    capitulo: '2.3'
publicado: true
---

## Intuición

Una máquina llena paquetes de café que deberían pesar 500 g. El control de calidad quiere saber dos cosas: cuánto pesan en promedio y qué tanto varían. Ninguna de las dos se conoce, y además están ligadas: si la máquina es muy irregular, unas cuantas mediciones dicen poco sobre el peso medio.

El modelo normal con gamma inversa expresa esa dependencia. Primero describe la incertidumbre sobre la varianza con una gamma inversa. Luego, para cada varianza posible, describe la media con una normal cuya dispersión es proporcional a esa varianza. El prior equivale a haber pesado $\kappa_0$ paquetes para la media y $2\alpha_0$ paquetes para la varianza.

Con cada pesada, los cuatro números del prior se actualizan con fórmulas cerradas, y la posterior conjunta es una montaña sobre el plano (media, varianza) que se angosta y se mueve hacia lo que muestran los datos. La media, ya sin condicionar a la varianza, tiene colas más pesadas que una normal: una $t$ de Student.

## Definición

:::definicion[Modelo normal con gamma inversa]
$$
\sigma^2 \sim \operatorname{GammaInv}(\alpha_0, \beta_0), \qquad \mu \mid \sigma^2 \sim \mathcal{N}(\mu_0, \sigma^2/\kappa_0), \qquad X_i \mid \mu, \sigma^2 \overset{\text{iid}}{\sim} \mathcal{N}(\mu, \sigma^2).
$$
Con $n$ datos de media $\bar{x}$ y suma de cuadrados $S = \sum_i (x_i - \bar{x})^2$, la posterior es del mismo tipo con
$$
\kappa_n = \kappa_0 + n,\quad \mu_n = \frac{\kappa_0\mu_0 + n\bar{x}}{\kappa_n},\quad \alpha_n = \alpha_0 + \frac{n}{2},\quad \beta_n = \beta_0 + \frac{S}{2} + \frac{\kappa_0 n (\bar{x} - \mu_0)^2}{2\kappa_n}.
$$
:::

donde $\mu$ y $\sigma^2$ son la media y la varianza desconocidas; $\mu_0$ es la media a priori; $\kappa_0 > 0$ es el número equivalente de observaciones que respalda a $\mu_0$; $\alpha_0 > 0$ y $\beta_0 > 0$ son la forma y la escala de la gamma inversa; $\mu_n, \kappa_n, \alpha_n, \beta_n$ son los valores posteriores.

Las marginales son $\sigma^2 \mid x \sim \operatorname{GammaInv}(\alpha_n, \beta_n)$ y $\mu \mid x \sim t_{2\alpha_n}\!\left(\mu_n,\ \beta_n/(\alpha_n\kappa_n)\right)$, una $t$ de Student con $2\alpha_n$ grados de libertad, centro $\mu_n$ y escala al cuadrado $\beta_n/(\alpha_n\kappa_n)$.

## Cómo usar la visualización

Arriba aparecen las básculas con cada pesada. Abajo, la superficie es la densidad posterior conjunta de $(\mu, \sigma^2)$, con curvas de nivel en la superficie y en el piso; el punto marca la media de $\mu$ y la de $\sigma^2$. La superficie se gira arrastrando.

Experimentos sugeridos:

1. Con 0 pesadas la montaña es baja y extendida; avanza y observa que se vuelve alta y estrecha.
2. Mira la forma de embudo: para varianzas pequeñas la montaña es angosta en $\mu$, y para varianzas grandes es ancha. Esa es la dependencia $\mu \mid \sigma^2 \sim \mathcal{N}(\mu_0, \sigma^2/\kappa_0)$.
3. En la figura de propiedades $\kappa_0 = 10$; compara la media posterior con la de la vista principal.

## Ejemplo

Prior: $\mu_0 = 500$ g, $\kappa_0 = 1$, $\alpha_0 = 2$, $\beta_0 = 8$, de modo que $\mathbb{E}[\sigma^2] = \beta_0/(\alpha_0 - 1) = 8$ g².

Pesadas: $503.2,\ 498.7,\ 501.5,\ 506.1,\ 499.4,\ 502.8,\ 504.0,\ 500.3$, con $n = 8$, $\bar{x} = 502.0$ y $S = 43.68$.

1. $\kappa_n = 9$, $\mu_n = (500 + 8 \cdot 502)/9 = 501.78$ g.
2. $\alpha_n = 2 + 4 = 6$.
3. $\beta_n = 8 + 21.84 + \dfrac{1 \cdot 8 \cdot 2^2}{2 \cdot 9} = 31.62$.
4. Varianza: $\mathbb{E}[\sigma^2 \mid x] = 31.62/5 = 6.32$ g², con intervalo creíble al 95 % $[2.71,\ 14.36]$.
5. Media: $t$ de Student con $12$ grados de libertad, centro $501.78$ y escala $\sqrt{31.62/54} = 0.765$; intervalo al 95 % $501.78 \pm 2.179 \cdot 0.765 = [500.11,\ 503.44]$ g.

:::figura[Ocho pesadas: posterior conjunta NIG(501.78, 9, 6, 31.62)]{componente="ConjugateLab"}
```yaml
modo: normal-gamma-inversa
mu0: 500
kappa0: 1
alpha0: 2
beta0: 8
datos: [503.2, 498.7, 501.5, 506.1, 499.4, 502.8, 504.0, 500.3]
unidad: g
```
:::

## Propiedades

- **Conjugación.** La familia normal con gamma inversa es cerrada bajo datos normales con media y varianza desconocidas.
- **Media marginal $t$.** Integrar $\sigma^2$ convierte la normal condicional en una $t$ de Student: la incertidumbre sobre la varianza ensancha las colas.
- **Penalización por desacuerdo.** El término $\kappa_0 n (\bar{x} - \mu_0)^2/(2\kappa_n)$ de $\beta_n$ aumenta la varianza estimada cuando los datos contradicen la media a priori.
- **Límite no informativo.** Con $\kappa_0 \to 0$, $\alpha_0 \to -1/2$ y $\beta_0 \to 0$ el intervalo para $\mu$ coincide con el intervalo $t$ clásico $\bar{x} \pm t_{n-1}\, s/\sqrt{n}$.
- **Predictiva.** Un dato nuevo sigue una $t_{2\alpha_n}(\mu_n,\ \beta_n(\kappa_n + 1)/(\alpha_n\kappa_n))$.

Con $\kappa_0 = 10$ (el prior sobre la media vale 10 pesadas), los mismos datos dan $\mu_n = 500.89$ g y $\beta_n = 38.73$, con $\mathbb{E}[\sigma^2 \mid x] = 7.75$ g²: el desacuerdo entre 500 y 502 se paga con más varianza.

:::figura[Prior firme sobre la media (κ₀ = 10): μₙ = 500.89 g y más varianza]{componente="ConjugateLab"}
```yaml
modo: normal-gamma-inversa
mu0: 500
kappa0: 10
alpha0: 2
beta0: 8
datos: [503.2, 498.7, 501.5, 506.1, 499.4, 502.8, 504.0, 500.3]
unidad: g
```
:::

## Errores comunes

- **Usar priors independientes para $\mu$ y $\sigma^2$ y esperar conjugación.** Un prior normal para $\mu$ independiente de una gamma inversa para $\sigma^2$ no es conjugado; la conjugación exige que la varianza de $\mu$ sea proporcional a $\sigma^2$.
- **Reportar un intervalo normal para $\mu$.** La marginal es una $t$; con pocos datos el intervalo normal es demasiado angosto.
- **Confundir la escala de la $t$ con la desviación posterior.** La desviación de $\mu \mid x$ es la escala por $\sqrt{\nu/(\nu - 2)}$, con $\nu = 2\alpha_n$; solo coinciden en el límite.

## Conexiones

Generaliza el [[modelo-normal-normal]] al caso de varianza desconocida. Usa la [[distribucion-gamma-inversa]] y produce marginales [[distribucion-t-de-student|t de Student]]. Es uno de los [[priors-conjugados]] con más de un parámetro y la base de la regresión lineal bayesiana con varianza desconocida.

## Formulario

:::formula[Prior normal con gamma inversa]
$$
\sigma^2 \sim \operatorname{GammaInv}(\alpha_0, \beta_0),\qquad \mu \mid \sigma^2 \sim \mathcal{N}\!\left(\mu_0, \frac{\sigma^2}{\kappa_0}\right)
$$
- $\mu_0$: media a priori; $\kappa_0$: observaciones equivalentes para la media.
- $\alpha_0$: forma; $\beta_0$: escala de la gamma inversa.
:::

:::formula[Actualización]
$$
\kappa_n = \kappa_0 + n,\quad \mu_n = \frac{\kappa_0\mu_0 + n\bar{x}}{\kappa_n},\quad \alpha_n = \alpha_0 + \frac{n}{2},\quad \beta_n = \beta_0 + \frac{S}{2} + \frac{\kappa_0 n(\bar{x} - \mu_0)^2}{2\kappa_n}
$$
- $n$: número de datos; $\bar{x}$: su media.
- $S = \sum_i (x_i - \bar{x})^2$: suma de cuadrados alrededor de la media.
:::

:::formula[Marginal de la varianza]
$$
\sigma^2 \mid x \sim \operatorname{GammaInv}(\alpha_n, \beta_n), \qquad \mathbb{E}[\sigma^2 \mid x] = \frac{\beta_n}{\alpha_n - 1}\ (\alpha_n > 1)
$$
- $\alpha_n$, $\beta_n$: forma y escala posteriores.
:::

:::formula[Marginal de la media]
$$
\mu \mid x \sim t_{2\alpha_n}\!\left(\mu_n,\ \frac{\beta_n}{\alpha_n \kappa_n}\right)
$$
- $t_\nu(m, s^2)$: $t$ de Student con $\nu$ grados de libertad, centro $m$ y escala al cuadrado $s^2$.
- $2\alpha_n$: grados de libertad.
:::
