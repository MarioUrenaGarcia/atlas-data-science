---
id: punto-de-quiebre
titulo: Punto de quiebre
titulo_en: Breakdown point
alias:
  - punto de ruptura
  - breakdown point
modulo: 6
submodulo: '6.8'
orden: 2
nivel: intermedio
prerrequisitos:
  - robustez-estadistica
etiquetas:
  - robustez
  - valores atípicos
  - contaminación
resumen: >
  Es la fracción más pequeña de datos que, reemplazados por valores arbitrarios, puede llevar al
  estimador a cualquier valor. Vale 0 para la media y 50 % para la mediana.
formula: '\varepsilon^{*}_n(T, \mathbf{x}) = \min\Big\{\frac{m}{n} : \sup_{\mathbf{x}^{(m)}} \big|T(\mathbf{x}^{(m)}) - T(\mathbf{x})\big| = \infty\Big\}'
visualizacion:
  componente: RobustnessLab
  parametros:
    modo: contaminacion
    n: 40
    desplazamiento: 30
referencias:
  - clave: wasserman
  - clave: casella-berger
publicado: true
---

## Intuición

Si un adversario pudiera cambiar algunos de los pesos registrados por los valores que quisiera, ¿cuántos necesitaría cambiar para que el estimador diga cualquier cosa, por ejemplo que un paquete típico pesa una tonelada? Para la media basta uno: lo vuelve enorme y arrastra el promedio tan lejos como quiera. Para la mediana necesita cambiar la mitad de los datos, porque mientras más de la mitad sean buenos, el valor del centro sigue siendo uno de ellos.

Esa fracción mínima es el punto de quiebre. Mide la robustez global del estimador: cuánta contaminación aguanta antes de romperse por completo. No dice qué tan bien funciona con poca contaminación; para eso está la función de influencia. Pero un punto de quiebre de 0 es una advertencia clara: un solo error de captura basta para invalidar el resultado.

## Definición

:::definicion[Punto de quiebre de reemplazo en muestra finita]
Sea $\mathbf{x} = (x_1, \dots, x_n)$ una muestra y $\mathbf{x}^{(m)}$ cualquier muestra obtenida al reemplazar $m$ de sus valores por valores arbitrarios. El punto de quiebre del estimador $T$ es
$$
\varepsilon^{*}_n(T, \mathbf{x}) = \min\Big\{\frac{m}{n} : \sup_{\mathbf{x}^{(m)}} \big|T(\mathbf{x}^{(m)}) - T(\mathbf{x})\big| = \infty\Big\}.
$$
El punto de quiebre asintótico es el límite cuando $n \to \infty$.
:::

:::nota[Qué significa cada símbolo]
- $\mathbf{x}$: muestra original; $n$: tamaño; $m$: número de valores reemplazados.
- $\mathbf{x}^{(m)}$: muestra con $m$ valores cambiados; $T$: estimador; $\sup$: el peor caso sobre todos los reemplazos.
- $\varepsilon^{*}_n$: punto de quiebre en muestra finita.
:::

## Cómo usar la visualización

Los pesos contaminados se desplazan 30 kg, mucho más que la dispersión de los buenos. Conforme crece la fracción contaminada, cada curva de abajo se mantiene cerca del valor real hasta que se rompe y salta hacia los datos erróneos. El punto donde salta cada una es su punto de quiebre en esta muestra.

Experimentos sugeridos:

1. Leer en el eje horizontal dónde salta la media recortada al 10 %: justo después de que la contaminación supera lo que recorta.
2. Observar que la mediana, Huber y Tukey aguantan casi hasta el 50 %.
3. Activar la comparación de escalas: la desviación estándar se rompe con un dato, la MAD hasta cerca del 50 %.

## Ejemplo

Puntos de quiebre de estimadores comunes, con $n = 20$:

1. Media: reemplazar $m = 1$ valor basta; $\varepsilon^{*} = 1/20 = 0.05$, y tiende a 0.
2. Media recortada al 10 %: recorta 2 valores por lado; con 3 valores grandes, uno sobrevive al recorte. $\varepsilon^{*} = 3/20 = 0.15$, que tiende a 0.10.
3. Mediana: con 10 valores cambiados (la mitad) el promedio del décimo y undécimo ordenados puede volverse arbitrario. $\varepsilon^{*} = 10/20 = 0.50$.
4. Desviación estándar: 0.05, como la media; MAD: 0.50, como la mediana.

:::figura[Escalas con errores de 30 kg: la desviación estándar se rompe con el primer error; el rango intercuartílico aguanta hasta cerca del 25 % y la MAD hasta cerca del 50 %.]{componente="RobustnessLab"}
```yaml
modo: contaminacion
n: 40
desplazamiento: 30
escala: true
```
:::

## Propiedades

- **El máximo posible es 50 %** para estimadores equivariantes de posición: con más de la mitad de datos malos no se puede distinguir cuál es la población buena.
- **Media recortada al $\alpha$:** punto de quiebre $\alpha$.
- **Estimadores M de posición** con escala MAD (Huber, Tukey): 50 %.
- **Regresión:** mínimos cuadrados tiene 0; la regresión M con pérdida de Huber también, por los puntos de apalancamiento; los estimadores LTS y MM alcanzan 50 %.
- **No mide la eficiencia:** la mediana tiene el punto de quiebre máximo y una eficiencia de 64 % con datos normales.

:::figura[Errores de 4 kg: con desplazamientos moderados ningún estimador salta de golpe, pero todos se van sesgando; el punto de quiebre describe el peor caso, no el típico.]{componente="RobustnessLab"}
```yaml
modo: contaminacion
n: 40
desplazamiento: 4
```
:::

## Errores comunes

- **Pensar que un punto de quiebre alto garantiza estimaciones precisas.** Antes de romperse, el estimador puede tener un sesgo considerable.
- **Confundirlo con la proporción de atípicos que se espera.** Es una cota de peor caso, independiente de cuántos errores haya realmente.
- **Olvidar que la escala también se rompe.** Un estimador M con escala de desviación estándar hereda su punto de quiebre de 0.

:::figura[Veinte paquetes: el punto de quiebre en muestra finita avanza a saltos de 1/20 y la media recortada salta al pasar de 2 a 3 errores.]{componente="RobustnessLab"}
```yaml
modo: contaminacion
n: 20
desplazamiento: 30
```
:::

## Conexiones

Cuantifica la [[robustez-estadistica]] global; la local la mide la [[funcion-de-influencia]]. Explica por qué la [[mediana-y-mad-como-estimadores-robustos]] son el punto de partida de los estimadores M y del [[estimador-de-covarianza-de-determinante-minimo-mcd]].

## Formulario

:::formula[Punto de quiebre en muestra finita]
$$
\varepsilon^{*}_n(T, \mathbf{x}) = \min\Big\{\frac{m}{n} : \sup_{\mathbf{x}^{(m)}} \big|T(\mathbf{x}^{(m)}) - T(\mathbf{x})\big| = \infty\Big\}
$$

- $m$: valores reemplazados; $n$: tamaño de muestra; $\mathbf{x}^{(m)}$: muestra contaminada; $T$: estimador.
:::

:::formula[Valores de referencia]
$$
\varepsilon^{*}(\bar{x}) = 0,\qquad \varepsilon^{*}(\bar{x}_\alpha) = \alpha,\qquad \varepsilon^{*}(\tilde{x}) = \varepsilon^{*}(\text{MAD}) = \tfrac{1}{2}
$$

- $\bar{x}$: media; $\bar{x}_\alpha$: media recortada al $\alpha$; $\tilde{x}$: mediana; $\text{MAD}$: desviación absoluta mediana.
:::
