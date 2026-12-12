---
id: m-estimadores
titulo: M-estimadores
titulo_en: M-estimators
alias:
  - estimadores M
  - estimador de Huber
  - estimación robusta
modulo: 6
submodulo: '6.2'
orden: 29
nivel: avanzado
prerrequisitos:
  - maxima-verosimilitud
  - desviacion-absoluta-mediana
etiquetas:
  - inferencia
  - robustez
  - valores atípicos
  - ecuaciones de estimación
resumen: >
  Estiman un parámetro minimizando una suma de pérdidas de los residuos, o resolviendo la ecuación con su
  derivada. Incluyen la media, la mediana y la máxima verosimilitud, y permiten estimadores robustos a atípicos.
formula: '\hat{\theta} = \arg\min_\theta \sum_{i=1}^{n}\rho\Big(\frac{x_i - \theta}{s}\Big) \iff \sum_{i=1}^{n}\psi\Big(\frac{x_i - \hat{\theta}}{s}\Big) = 0'
visualizacion:
  componente: EstimatingEquationsLab
  parametros:
    modo: m-estimador
    perdida: huber
referencias:
  - clave: wasserman
  - clave: hastie-esl
  - clave: casella-berger
    capitulo: '10'
publicado: true
---

## Intuición

Para resumir nueve tiempos de reacción parecidos y uno anómalo (un participante se distrajo), la media se desplaza hacia el dato raro y la mediana lo ignora por completo, pero también ignora buena parte de la información de los demás datos. Un punto intermedio es tratar cada residuo según su tamaño: los pequeños cuentan como en la media y los grandes cuentan menos.

Un **M-estimador** formaliza esa idea. Se elige una función de pérdida $\rho$ y se busca el valor que minimiza la suma de pérdidas de los residuos. Con la pérdida cuadrática resulta la media; con el valor absoluto, la mediana; con la de Huber, cuadrática cerca de cero y lineal lejos, un compromiso que conserva casi toda la eficiencia de la media con datos normales y limita la influencia de cualquier observación. La derivada de la pérdida, $\psi$, mide cuánto puede jalar cada dato a la estimación.

## Definición

:::definicion[M-estimador de localización]
Dada una función de pérdida $\rho$ con derivada $\psi = \rho'$ y una escala $s$, el **M-estimador** es
$$
\hat{\theta} = \arg\min_\theta \sum_{i=1}^{n}\rho\Big(\frac{x_i - \theta}{s}\Big),
$$
o, equivalentemente, la solución de la ecuación de estimación $\sum_{i=1}^{n}\psi\big((x_i - \hat{\theta})/s\big) = 0$.
:::

Pérdidas usuales, con residuo estandarizado $u$:

- **Cuadrática:** $\rho(u) = u^2/2$, $\psi(u) = u$; da la media.
- **Absoluta:** $\rho(u) = |u|$, $\psi(u) = \operatorname{sign}(u)$; da la mediana.
- **Huber:** $\psi(u) = \max(-k, \min(k, u))$, con $k = 1.345$ para 95 % de eficiencia en la normal.
- **Bicuadrada de Tukey:** $\psi(u) = u(1 - u^2/k^2)^2$ si $|u| \le k$ y 0 si no, con $k = 4.685$; anula a los atípicos lejanos.

La escala suele fijarse con la desviación absoluta mediana normalizada, $s = 1.4826\,\operatorname{MAD}$. La máxima verosimilitud es el caso $\rho = -\log f$.

:::nota[Qué significa cada símbolo]
- $\hat{\theta}$: M-estimador; $\theta$: parámetro de localización.
- $x_1, \dots, x_n$: datos; $n$: tamaño de muestra.
- $\rho$: función de pérdida; $\psi = \rho'$: función de influencia (salvo constantes).
- $s$: escala robusta; $\operatorname{MAD}$: desviación absoluta mediana; $u$: residuo estandarizado.
- $k$: constante de ajuste de las pérdidas de Huber y de Tukey; $f$: densidad del modelo.
:::

## Cómo usar la visualización

Nueve tiempos de reacción cercanos a 10 y un dato atípico que se aleja hasta 20. Arriba, los datos y las cuatro estimaciones (media, mediana, Huber y Tukey); abajo a la izquierda, la función objetivo de la pérdida elegida; a la derecha, su función $\psi$ con el residuo del atípico marcado.

Experimentos sugeridos:

1. Reproducir: la media sigue al atípico; Huber se mueve poco y deja de moverse cuando el residuo supera $k$; Tukey vuelve al grupo cuando el residuo pasa de $k$.
2. Elegir Huber y subir $k$ a 8: mientras el residuo del atípico sea menor que $k$ la estimación coincide con la media; con el atípico en 20 el residuo supera 26 escalas, sigue recortado y Huber da 10.33 frente a 11 de la media.
3. Elegir Tukey y observar la función objetivo: puede tener varios mínimos locales.

## Ejemplo

Cinco mediciones de una concentración: 10.1, 9.8, 10.0, 10.3 y 14.0 mg/L.

1. Media: $54.2/5 = 10.84$; mediana: 10.1.
2. Escala: desviaciones absolutas respecto a la mediana 0, 0.3, 0.1, 0.2 y 3.9; su mediana es 0.2, así que $s = 1.4826 \times 0.2 = 0.297$.
3. Huber con $k = 1.345$: la solución es $\hat{\theta} = 10.150$. Los residuos estandarizados son $-0.17$, $-1.18$, $-0.51$, $0.51$ y $12.99$; el último se recorta a $1.345$.
4. Comprobación: $-0.17 - 1.18 - 0.51 + 0.51 + 1.345 \approx 0$.
5. El atípico recibe un peso efectivo de $1.345/12.99 = 0.10$; los demás, 1. Con Tukey su peso es 0 y $\hat{\theta} = 10.05$.

:::figura[Las mediciones del ejemplo con el atípico llevado hasta 14: Huber queda cerca de 10.15.]{componente="EstimatingEquationsLab"}
```yaml
modo: m-estimador
datos: [10.1, 9.8, 10.0, 10.3]
perdida: huber
atipico: 14
```
:::

## Propiedades

- **Influencia acotada:** si $\psi$ es acotada, un solo dato no puede mover la estimación sin límite.
- **Normalidad asintótica:** $\sqrt{n}(\hat{\theta} - \theta) \to \mathcal{N}\big(0,\ s^2\,\mathbb{E}[\psi(U)^2]/(\mathbb{E}[\psi'(U)])^2\big)$, la varianza tipo sándwich, donde $U$ es el residuo estandarizado y $\psi'$ la derivada de $\psi$.
- **Eficiencia ajustable:** la constante $k$ regula el compromiso entre eficiencia en la normal y resistencia.
- **Cálculo** por mínimos cuadrados reponderados iterativamente, con pesos $w_i = \psi(u_i)/u_i$.
- **Generalizan** a la regresión: $\sum \rho\big((y_i - \mathbf{x}_i^\top\boldsymbol{\beta})/s\big)$.

:::figura[Bicuadrada de Tukey con el atípico en 30: una vez lejos, su influencia es cero y la estimación coincide con la de los datos limpios.]{componente="EstimatingEquationsLab"}
```yaml
modo: m-estimador
perdida: tukey
atipico: 30
```
:::

## Errores comunes

- **Olvidar la escala.** Sin dividir entre $s$, el resultado depende de las unidades de medida.
- **Creer que robusto significa mejor siempre.** Con datos realmente normales, la media es la más eficiente; la ganancia aparece cuando hay atípicos o colas pesadas.
- **Ignorar los mínimos locales de pérdidas no convexas.** Con Tukey, el resultado depende del valor inicial; conviene empezar en la mediana.

:::figura[Pérdida cuadrática: la influencia del atípico crece sin límite y la media lo sigue a donde vaya.]{componente="EstimatingEquationsLab"}
```yaml
modo: m-estimador
perdida: cuadratica
atipico: 25
```
:::

## Conexiones

Los M-estimadores generalizan la [[maxima-verosimilitud]], la [[mediana]] y los [[estimadores-de-minimos-cuadrados]]. La escala robusta usa la [[desviacion-absoluta-mediana]]. Su varianza asintótica se compara con la [[cota-de-cramer-rao]] mediante la [[eficiencia-relativa]].

## Formulario

:::formula[M-estimador]
$$
\hat{\theta} = \arg\min_\theta \sum_{i=1}^{n}\rho\Big(\frac{x_i - \theta}{s}\Big)
$$

- $\hat{\theta}$: M-estimador; $\theta$: valor de localización evaluado; $\rho$: pérdida; $x_i$: datos; $s$: escala; $n$: tamaño.
:::

:::formula[Ecuación de estimación]
$$
\sum_{i=1}^{n}\psi\Big(\frac{x_i - \hat{\theta}}{s}\Big) = 0
$$

- $\psi = \rho'$: función de influencia; $\hat{\theta}$: estimación; $x_i$: datos; $s$: escala; $n$: tamaño.
:::

:::formula[Huber]
$$
\psi_k(u) = \max(-k, \min(k, u))
$$

- $u$: residuo estandarizado; $\psi_k$: función de influencia de Huber; $k$: constante de ajuste, 1.345 por defecto.
:::

:::formula[Tukey]
$$
\psi_k(u) = u\Big(1 - \frac{u^2}{k^2}\Big)^2\,\mathbf{1}\{|u| \le k\}
$$

- $u$: residuo estandarizado; $\psi_k$: función de influencia con constante $k$; $k$: 4.685 por defecto; $\mathbf{1}\{\cdot\}$: indicadora.
:::

:::formula[Escala robusta]
$$
s = 1.4826\,\operatorname{mediana}_i\,|x_i - \operatorname{mediana}(x)|
$$

- $s$: escala robusta; $\operatorname{mediana}$: valor central de los datos ordenados; $x_i$: datos; 1.4826: factor que hace a $s$ consistente para la desviación estándar de una normal.
:::

:::formula[Varianza asintótica]
$$
\operatorname{Var}\big(\sqrt{n}(\hat{\theta} - \theta)\big) \to s^2\,\frac{\mathbb{E}[\psi(U)^2]}{\big(\mathbb{E}[\psi'(U)]\big)^2}
$$

- $\hat{\theta}$: M-estimador; $\theta$: valor verdadero; $n$: tamaño; $U$: residuo estandarizado aleatorio; $\psi$: función de influencia; $\psi'$: su derivada; $s$: escala que estandariza los residuos.
:::
