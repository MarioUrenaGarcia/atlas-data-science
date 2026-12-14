---
id: estimador-m-de-huber
titulo: Estimador M de Huber
titulo_en: Huber M-estimator
alias:
  - estimador de Huber
  - M-estimador de Huber
modulo: 6
submodulo: '6.8'
orden: 4
nivel: intermedio
prerrequisitos:
  - funcion-de-influencia
etiquetas:
  - robustez
  - estimadores M
  - mínimos cuadrados reponderados
resumen: >
  Minimiza una pérdida cuadrática para residuos pequeños y lineal para los grandes. Con k = 1.345 tiene
  95 % de eficiencia con datos normales y una influencia acotada ante valores atípicos.
formula: '\hat{\mu}_H = \arg\min_{\mu} \sum_{i=1}^{n} \rho_k\Big(\frac{x_i - \mu}{\hat{s}}\Big),\quad \psi_k(u) = \max(-k, \min(k, u))'
visualizacion:
  componente: RobustnessLab
  parametros:
    modo: perdidas
    funcion: huber
    k: 1.345
    atipicos: 3
referencias:
  - clave: wasserman
  - clave: hastie-esl
publicado: true
---

## Intuición

La media minimiza la suma de los cuadrados de los residuos; como un residuo de 10 cuenta 100 veces más que uno de 1, los datos lejanos mandan. La mediana minimiza la suma de los valores absolutos; ahí un residuo de 10 cuenta solo 10 veces más, y por eso es robusta, aunque desperdicia información cuando los datos son normales.

Huber combina las dos: cuadrado para los residuos pequeños, donde los datos son confiables, y valor absoluto para los grandes, donde podrían ser errores. El cambio ocurre en $k$ desviaciones robustas del centro. El resultado se calcula como un promedio ponderado: los datos cercanos tienen peso 1 y los lejanos, un peso que decrece como $k/|u|$, de modo que su empuje sobre el estimador queda limitado. Con $k = 1.345$ se pierde solo 5 % de eficiencia si los datos son normales.

## Definición

:::definicion[Estimador M de Huber]
Con escala robusta $\hat{s}$ (por ejemplo, $1.4826\,\text{MAD}$) y constante $k > 0$,
$$
\rho_k(u) = \begin{cases} u^2/2 & |u| \le k \\ k|u| - k^2/2 & |u| > k \end{cases},\qquad
\psi_k(u) = \rho_k'(u) = \max(-k, \min(k, u)).
$$
El estimador $\hat{\mu}_H$ minimiza $\sum_i \rho_k\big((x_i - \mu)/\hat{s}\big)$, o resuelve $\sum_i \psi_k\big((x_i - \mu)/\hat{s}\big) = 0$. Se calcula con mínimos cuadrados reponderados:
$$
\hat{\mu}^{(t+1)} = \frac{\sum_i w_i x_i}{\sum_i w_i},\qquad w_i = \frac{\psi_k(u_i)}{u_i} = \min\Big(1, \frac{k}{|u_i|}\Big),\quad u_i = \frac{x_i - \hat{\mu}^{(t)}}{\hat{s}}.
$$
:::

:::nota[Qué significa cada símbolo]
- $x_i$: observación; $n$: tamaño de muestra; $\mu$: posición; $\hat{s}$: escala robusta; $k$: constante de ajuste.
- $\rho_k$: pérdida de Huber; $\psi_k$: su derivada; $u$: residuo estandarizado.
- $\hat{\mu}^{(t)}$: estimación en la iteración $t$; $w_i$: peso de la observación $i$; $\text{MAD}$: desviación absoluta mediana.
:::

## Cómo usar la visualización

Las tres gráficas pequeñas muestran $\rho$, $\psi$ y el peso $w = \psi/u$ en función del residuo estandarizado, con los paquetes de la iteración actual como puntos; las líneas punteadas marcan $\pm k$. Abajo, cada paquete aparece con un tamaño proporcional a su peso. La estimación parte de la media y en cada paso se recalculan los pesos; los paquetes mal etiquetados pierden peso y la estimación se aleja de la media.

Experimentos sugeridos:

1. Bajar $k$ a 0.5: casi todos los paquetes quedan en la zona lineal y el estimador se acerca a la mediana.
2. Subir $k$ a 8: todos los pesos valen 1 y el estimador coincide con la media.
3. Aumentar a 5 los paquetes mal etiquetados con $k = 1.345$: el estimador se mueve, pero mucho menos que la media.

## Ejemplo

Cinco tiempos de entrega (días): 3, 4, 4, 5, 12, con escala robusta $\hat{s} = 1.48$ y $k = 1.345$. Partimos de la mediana, $\hat{\mu}^{(0)} = 4$.

1. Residuos estandarizados: $(3-4)/1.48 = -0.68$, $0$, $0$, $0.68$, $(12-4)/1.48 = 5.41$.
2. Pesos: 1, 1, 1, 1 y $1.345/5.41 = 0.249$.
3. Nueva estimación: $\frac{3 + 4 + 4 + 5 + 0.249 \times 12}{4.249} = \frac{18.99}{4.249} = 4.47$ días.
4. Repitiendo, el peso del 12 sube un poco porque su residuo baja; el estimador converge cerca de 4.5 días, contra una media de 5.6 y una mediana de 4.

:::figura[Huber con k = 0.5: casi todos los paquetes tienen peso menor que 1 y la estimación se parece a la mediana.]{componente="RobustnessLab"}
```yaml
modo: perdidas
funcion: huber
k: 0.5
atipicos: 3
```
:::

## Propiedades

- **Problema convexo:** $\rho_k$ es convexa, así que la solución es única y el algoritmo converge desde cualquier inicio.
- **Influencia acotada** por $k/\mathbb{E}[\psi_k']$; punto de quiebre de 50 % en posición, si la escala es la MAD.
- **Eficiencia con datos normales:** 95 % con $k = 1.345$; 90 % con $k = 1.0$.
- **Óptimo minimax:** Huber lo derivó como el estimador que minimiza la varianza asintótica máxima en el modelo normal contaminado.
- **Casos extremos:** $k \to \infty$ da la media y $k \to 0$ da la mediana.

:::figura[Huber con k = 8: ningún residuo supera a k, todos los pesos son 1 y el estimador es la media, arrastrada por los paquetes mal etiquetados.]{componente="RobustnessLab"}
```yaml
modo: perdidas
funcion: huber
k: 8
atipicos: 3
```
:::

## Errores comunes

- **Usar la desviación estándar como escala.** Los atípicos la inflan, los residuos estandarizados se encogen y Huber deja de recortarlos.
- **Fijar $k$ en unidades de los datos.** $k$ se expresa en desviaciones robustas, no en kilogramos.
- **Esperar que descarte por completo los datos extremos.** Su peso baja como $k/|u|$, pero nunca llega a 0; para eso están los estimadores redescendientes.

:::figura[Sin paquetes mal etiquetados: todos los residuos son pequeños y Huber coincide casi con la media.]{componente="RobustnessLab"}
```yaml
modo: perdidas
funcion: huber
k: 1.345
atipicos: 0
```
:::

## Conexiones

Es el [[m-estimadores|estimador M]] robusto más usado, con la [[perdida-de-huber]] como función objetivo. Su [[funcion-de-influencia]] es la función $\psi_k$ recortada. La [[funcion-bicuadrada-de-tukey]] es su alternativa redescendiente y la [[regresion-robusta]] aplica la misma idea a rectas.

## Formulario

:::formula[Pérdida de Huber]
$$
\rho_k(u) = \begin{cases} u^2/2 & |u| \le k \\ k|u| - k^2/2 & |u| > k \end{cases}
$$

- $u$: residuo estandarizado; $k$: constante de ajuste.
:::

:::formula[Función ψ de Huber]
$$
\psi_k(u) = \max(-k, \min(k, u))
$$

- $\psi_k$: derivada de $\rho_k$; vale $u$ en el centro y $\pm k$ en los extremos.
:::

:::formula[Peso IRLS]
$$
w_i = \frac{\psi_k(u_i)}{u_i} = \min\Big(1, \frac{k}{|u_i|}\Big)
$$

- $w_i$: peso de la observación $i$; $u_i$: su residuo estandarizado.
:::

:::formula[Iteración]
$$
\hat{\mu}^{(t+1)} = \frac{\sum_i w_i x_i}{\sum_i w_i},\qquad u_i = \frac{x_i - \hat{\mu}^{(t)}}{\hat{s}}
$$

- $\hat{\mu}^{(t)}$: estimación en la iteración $t$; $x_i$: datos; $\hat{s}$: escala robusta fija.
:::
