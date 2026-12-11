---
id: teorema-de-wilks
titulo: Teorema de Wilks
titulo_en: Wilks' theorem
alias:
  - distribución asintótica de la razón de verosimilitudes
modulo: 6
submodulo: '6.4'
orden: 15
nivel: avanzado
prerrequisitos:
  - prueba-de-razon-de-verosimilitud
  - distribucion-chi-cuadrada
etiquetas:
  - inferencia
  - pruebas asintóticas
  - ji cuadrada
  - verosimilitud
resumen: >
  Bajo la hipótesis nula y condiciones de regularidad, menos dos veces el logaritmo de la razón de
  verosimilitudes tiende a una ji cuadrada con tantos grados de libertad como restricciones impone la nula.
formula: '-2\log\Lambda_n \xrightarrow{d} \chi^2_{r}\quad \text{bajo}\ H_0,\qquad r = \dim\Theta - \dim\Theta_0'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: wilks
    n: 10
    lambda: 2
    grupos: 2
referencias:
  - clave: casella-berger
    capitulo: '10'
  - clave: wasserman
publicado: true
---

## Intuición

La prueba de razón de verosimilitudes necesita saber qué valores del estadístico son "grandes" bajo la nula. Calcular su distribución exacta suele ser imposible, pero Wilks mostró que, con muchos datos, siempre es la misma: una ji cuadrada. La razón es que cerca del máximo la log-verosimilitud es casi una parábola; la caída al imponer la nula es entonces una suma de cuadrados de cantidades aproximadamente normales, una por cada restricción.

Eso hace a la prueba universal: no importa si el modelo es Poisson, binomial o una regresión logística, basta contar cuántos parámetros fija la nula. Con muestras pequeñas o datos muy discretos la aproximación es imperfecta, y conviene revisarla por simulación.

## Definición

:::teorema[Teorema de Wilks]
Sea $\Lambda_n$ la razón de verosimilitudes para $H_0: \theta \in \Theta_0$ con $n$ observaciones independientes. Si el modelo es regular y el valor verdadero está en el interior de $\Theta$, y $\Theta_0$ es una subvariedad de dimensión $\dim\Theta_0$ dentro de $\Theta$, entonces bajo $H_0$
$$
-2\log\Lambda_n \xrightarrow{d} \chi^2_r,\qquad r = \dim\Theta - \dim\Theta_0.
$$
:::

:::demostracion[Idea de la prueba]
Con un parámetro, la expansión de Taylor da $\ell(\theta_0) \approx \ell(\hat{\theta}) - \tfrac{1}{2}J(\hat{\theta})(\hat{\theta} - \theta_0)^2$, así que $-2\log\Lambda \approx J(\hat{\theta})(\hat{\theta} - \theta_0)^2$. Como $\sqrt{J}(\hat{\theta} - \theta_0)$ es aproximadamente normal estándar, su cuadrado es aproximadamente $\chi^2_1$.
:::

:::nota[Qué significa cada símbolo]
- $\Lambda_n$: razón de verosimilitudes con $n$ datos; $\xrightarrow{d}$: convergencia en distribución.
- $\Theta$, $\Theta_0$: espacio de parámetros y subconjunto de la nula; $\dim$: número de parámetros libres.
- $r$: grados de libertad; $\chi^2_r$: ji cuadrada.
- $J$: información observada; $\hat{\theta}$: estimador; $\theta_0$: valor bajo $H_0$.
:::

## Cómo usar la visualización

Se simulan datos bajo la nula: dos grupos de 10 conteos de Poisson con tasa común 2, y la nula fija ambas tasas en 2. El histograma de $-2\log\Lambda$ se compara con la densidad ji cuadrada con 2 grados de libertad, y las lecturas dan la proporción que supera el cuantil 95 %.

Experimentos sugeridos:

1. Con estos valores la proporción ronda 0.05: la aproximación funciona.
2. Cambiar el número de grupos: la densidad de referencia cambia de grados de libertad y el histograma la sigue.
3. Bajar la tasa a 0.3 y $n$ a 2: los conteos son casi todos 0 o 1 y la aproximación empeora.

## Ejemplo

Diez conteos de llamadas con suma 32; $H_0: \lambda = 2.5$.

1. $\hat{\lambda} = 3.2$.
2. $-2\log\Lambda = 2[32\log(3.2/2.5) - 10(3.2 - 2.5)] = 2(7.900 - 7) = 1.80$.
3. La nula fija un parámetro: $r = 1$.
4. $p = P(\chi^2_1 > 1.80) = 0.18$; no se rechaza.

:::figura[Una sola tasa con 10 conteos de Poisson con tasa 2.5, como en el ejemplo: el histograma sigue a la ji cuadrada con un grado de libertad.]{componente="HypothesisTestViz"}
```yaml
modo: wilks
n: 10
lambda: 2.5
grupos: 1
```
:::

## Propiedades

- **Grados de libertad = restricciones** impuestas por la nula.
- **No depende del modelo** más allá de la regularidad.
- **Error de aproximación** de orden $1/n$; existen correcciones como la de Bartlett.
- **Excepción de frontera:** si la nula está en el borde del espacio (una varianza igual a cero), el límite es una mezcla de ji cuadradas.

:::figura[Cinco tasas fijadas por la nula: el estadístico sigue una ji cuadrada con 5 grados de libertad.]{componente="HypothesisTestViz"}
```yaml
modo: wilks
n: 20
lambda: 4
grupos: 5
```
:::

## Errores comunes

- **Usar el número total de parámetros como grados de libertad.** Son solo los que la nula fija.
- **Confiar en la aproximación con muy pocos datos discretos.** Conviene simular o usar pruebas exactas.
- **Aplicarlo cuando la nula está en la frontera.** El límite no es $\chi^2_r$.

:::figura[Tasa 0.3 y 2 conteos por grupo: el estadístico toma pocos valores y la ji cuadrada lo describe mal.]{componente="HypothesisTestViz"}
```yaml
modo: wilks
n: 2
lambda: 0.3
grupos: 1
```
:::

## Conexiones

Da la distribución de la [[prueba-de-razon-de-verosimilitud]] usando la [[distribucion-chi-cuadrada]] y las [[propiedades-asintoticas-del-estimador-de-maxima-verosimilitud]]. El mismo límite rige para la [[prueba-de-wald]] y la [[prueba-score]].

## Formulario

:::formula[Teorema de Wilks]
$$
-2\log\Lambda_n \xrightarrow{d} \chi^2_r
$$

- $\Lambda_n$: razón de verosimilitudes con $n$ datos; $\xrightarrow{d}$: convergencia en distribución; $\chi^2_r$: ji cuadrada; $r = \dim\Theta - \dim\Theta_0$: número de restricciones; $\Theta$, $\Theta_0$: espacio completo y espacio de la nula.
:::

:::formula[Caso Poisson]
$$
-2\log\Lambda = 2\Big[S\log\frac{\bar{x}}{\lambda_0} - n(\bar{x} - \lambda_0)\Big]
$$

- $\Lambda$: razón de verosimilitudes; $S$: suma de los conteos; $\bar{x}$: media; $\lambda_0$: tasa bajo $H_0$; $n$: tamaño; $\log$: logaritmo natural.
:::

:::formula[Aproximación cuadrática]
$$
-2\log\Lambda \approx J(\hat{\theta})(\hat{\theta} - \theta_0)^2
$$

- $\Lambda$: razón de verosimilitudes; $J(\hat{\theta})$: información observada; $\hat{\theta}$: estimador de máxima verosimilitud; $\theta_0$: valor nulo.
:::
