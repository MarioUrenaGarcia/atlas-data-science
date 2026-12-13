---
id: prueba-de-johansen
titulo: Prueba de Johansen
titulo_en: Johansen test
alias:
  - prueba de traza
  - prueba del máximo valor propio
  - rango de cointegración
modulo: 11
submodulo: '11.4'
orden: 8
nivel: avanzado
prerrequisitos:
  - metodo-de-engle-granger
  - valores-y-vectores-propios
etiquetas:
  - cointegración
  - valores propios
  - multivariado
  - pruebas de hipótesis
resumen: >
  La prueba de Johansen estima cuántas relaciones de cointegración hay entre k series a partir de los valores propios de
  una matriz construida con correlaciones canónicas entre cambios y niveles.
formula: '\lambda_{\text{traza}}(r) = -T\sum_{i=r+1}^{k} \log(1 - \hat{\lambda}_i)'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: johansen
    rango: 1
    n: 200
referencias:
  - clave: shumway-stoffer
publicado: true
---

## Intuición

Con tres o más series puede haber más de una relación de equilibrio: por ejemplo, entre las tasas de interés a 1, 5 y 10 años pueden existir dos diferencias estables. Engle-Granger solo encuentra una relación y depende de qué serie se elige como dependiente. Johansen trabaja con todas las series a la vez dentro de un VAR y cuenta las relaciones.

La idea es buscar las combinaciones de los niveles que mejor predicen los cambios. Si una combinación de niveles está muy correlacionada con los cambios siguientes, es una relación de equilibrio: cuando se desvía, las series reaccionan para corregirla. Esas correlaciones, ordenadas de mayor a menor, son los valores propios $\hat{\lambda}_i$. Los grandes indican relaciones de cointegración; los cercanos a cero, direcciones sin equilibrio. La prueba de traza decide cuántos son distintos de cero.

## Definición

:::definicion[Prueba de traza de Johansen]
En el VECM $\Delta\mathbf{y}_t = \boldsymbol\Pi\,\mathbf{y}_{t-1} + \sum_{j=1}^{p-1}\boldsymbol\Gamma_j\Delta\mathbf{y}_{t-j} + \boldsymbol\varepsilon_t$, el rango de $\boldsymbol\Pi$ es el número $r$ de relaciones de cointegración. Se regresan $\Delta\mathbf{y}_t$ y $\mathbf{y}_{t-1}$ sobre las diferencias rezagadas, se forman las matrices de momentos de los residuos $\mathbf{S}_{00}$, $\mathbf{S}_{01}$, $\mathbf{S}_{11}$ y se obtienen los valores propios $\hat{\lambda}_1 \ge \cdots \ge \hat{\lambda}_k$ de $\mathbf{S}_{11}^{-1}\mathbf{S}_{10}\mathbf{S}_{00}^{-1}\mathbf{S}_{01}$. Para $H_0$: rango $\le r$, el estadístico de traza es

$$
\lambda_{\text{traza}}(r) = -T\sum_{i=r+1}^{k} \log(1 - \hat{\lambda}_i),
$$

y se prueba secuencialmente $r = 0, 1, \dots$ hasta no rechazar.
:::

:::nota[Qué significa cada símbolo]
- $\mathbf{y}_t$: vector de $k$ series; $\Delta$: primera diferencia.
- $\boldsymbol\Pi$: matriz de largo plazo; $r$: su rango; $\boldsymbol\Gamma_j$: matrices de corto plazo.
- $\mathbf{S}_{ij}$: matrices de covarianza de los residuos de las regresiones auxiliares.
- $\hat{\lambda}_i$: valores propios, cuadrados de correlaciones canónicas, entre 0 y 1.
- $T$: observaciones efectivas.
:::

## Cómo usar la visualización

Se simulan tres series a partir de caminatas aleatorias comunes con deriva más desviaciones estacionarias, con 0, 1 o 2 relaciones de cointegración según el selector; otro control fija $T$. La barra de pasos muestra las series, después los tres valores propios estimados como barras y luego las pruebas de traza para $r = 0$, $r \le 1$ y $r \le 2$, cada una contra su valor crítico al 5 % (línea punteada), hasta la primera que no rechaza. Las lecturas dan el rango elegido y el verdadero.

Experimentos sugeridos: con una relación verdadera, ver un valor propio grande y dos pequeños; reducir $T$ a 50 y observar cuándo la prueba deja de detectar la relación; con dos relaciones, ver dos valores propios grandes.

## Ejemplo

Con tres series y $T = 198$ observaciones efectivas, los valores propios son $\hat{\lambda}_1 = 0.2665$, $\hat{\lambda}_2 = 0.0640$ y $\hat{\lambda}_3 = 0.0000$.

1. $r = 0$: $\lambda_{\text{traza}} = -198[\log 0.7335 + \log 0.9360 + \log 1.0000] = -198(-0.3099 - 0.0661) = 74.46$. Valor crítico al 5 %: 29.80. Se rechaza.
2. $r \le 1$: $\lambda_{\text{traza}} = -198\log 0.9360 = 13.10$. Valor crítico: 15.49. No se rechaza.
3. Conclusión: una relación de cointegración.

:::figura[Las series del ejemplo, con una relación: valores propios 0.2665, 0.0640 y 0.0000, trazas 74.46 y 13.10 contra 29.80 y 15.49, y rango elegido 1.]{componente="ARMAGenerator"}
```yaml
modo: johansen
rango: 1
n: 200
semilla: 1
```
:::

## Propiedades

- **Valores críticos no estándar** que dependen de $k - r$ y de los términos deterministas.
- **Prueba del máximo valor propio.** Alternativa que compara rango $r$ contra $r + 1$ con $-T\log(1 - \hat{\lambda}_{r+1})$.
- **Invariante a la normalización.** No depende de qué serie se pone primero.

## Errores comunes

- **Usar series con distinto orden de integración.** La prueba supone que todas son $I(1)$.
- **Ignorar la especificación determinista.** Constante y tendencia cambian los valores críticos.
- **Tomar el rango sin revisar estabilidad.** Con pocos datos, los resultados cambian con el número de rezagos.

:::figura[La misma estructura con solo 50 datos: la traza para r = 0 es 25.51, menor que 29.80, y la prueba concluye que no hay cointegración.]{componente="ARMAGenerator"}
```yaml
modo: johansen
rango: 1
n: 50
semilla: 2
```
:::

## Conexiones

Generaliza el [[metodo-de-engle-granger]] para contar relaciones de [[cointegracion]], usa los [[valores-y-vectores-propios]] y estima el rango del [[modelo-de-correccion-de-errores-vectorial-vecm]].

## Formulario

:::formula[Estadístico de traza]
$$
\lambda_{\text{traza}}(r) = -T\sum_{i=r+1}^{k} \log(1 - \hat{\lambda}_i)
$$

- $\hat{\lambda}_i$: valores propios ordenados; $T$: observaciones; $r$: rango bajo la nula.
:::

:::formula[Estadístico del máximo valor propio]
$$
\lambda_{\max}(r) = -T\log(1 - \hat{\lambda}_{r+1})
$$

- Compara rango $r$ contra $r + 1$.
:::
